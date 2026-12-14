import type { RiderState, Input } from '../rider/types.ts'
import type { Setup } from './config.ts'
import { atDistance, dist, yawTo, type Course } from './route.ts'
import { advanceBot, entrants, slipstream, type Rival } from './rivals.ts'

export const challenges = [
  ['冲到 32 km/h', 'Hit 32 km/h'], ['腾空 0.3 秒', 'Airborne for 0.3 s'],
  ['翘头 1 秒', 'Wheelie for 1 s'], ['俯身 2 秒', 'Tuck for 2 s'],
]
export const events = [
  ['逆风 · 阻力增加', 'Headwind · extra drag'], ['顺风 · 风阻降低', 'Tailwind · less drag'],
  ['空投 · 携带 8 kg', 'Airdrop · carrying 8 kg'],
]
export type Outcome = 'complete' | 'timeout' | 'ended'
export type RideRecord = {
  setup: Setup; date: number; time: number; distance: number; topSpeed: number; outcome: Outcome
  score: number; rank: number; delivered: number
}

export class Ride {
  readonly setup: Setup
  readonly course: Course
  readonly bots: Rival[]
  readonly laps: number
  readonly limit: number
  elapsed = 0
  distance = 0
  topSpeed = 0
  lap = 1
  progress = 0
  rank = 1
  count = 0
  draft = 0
  impact = false
  score = 0
  combo = 0
  bonus = 0
  objective = 0
  outcome?: Outcome
  private checkpointDistance = 0
  private lastDistance = 0
  private hold = 0
  private tricks = 0
  private air = 0
  private streak = 0
  private action = 0

  constructor(s: Setup, c: Course) {
    this.setup = s
    this.course = c
    this.bots = entrants(s)
    this.laps = s.mode === 1 ? s.laps : 1
    this.limit = s.mode === 4 ? 90 : s.mode === 3 ? 25 + c.length / 6 + c.stops.length * 5
      : s.mode === 2 ? 15 + c.length / 8 : s.mode === 5 ? 75 + c.length / 5 : 0
    for (const bot of this.bots) advanceBot(bot, c, 0)
  }
  get remaining() { return this.course.length * (this.laps - this.lap + 1) - this.progress }
  get cargo() {
    if (this.setup.mode !== 3) return 0
    return this.setup.cargo * (1 - this.count / this.course.stops.length)
  }
  get challenge() { return (this.setup.seed + this.setup.route + this.objective * 3) % challenges.length }
  get event() {
    if (this.setup.mode !== 5 || this.elapsed % 22 < 10) return -1
    return (this.setup.seed + Math.floor(this.elapsed / 22) * 7 + this.setup.map) % events.length
  }
  input(input: Input): Input {
    return {
      ...input, cargo: this.event === 2 ? 8 : this.cargo,
      brake: this.event === 0 ? Math.min(1, input.brake + .11) : input.brake,
      draft: this.event === 1 ? 1 : this.draft,
    }
  }
  get target() { return this.course.stops[this.count] }
  get guide() {
    return atDistance(this.course, Math.min(this.target?.d ?? this.course.length, this.progress + 16))
  }
  reset(player: RiderState) {
    this.lastDistance = player.distance
    this.tricks = player.tricks
    this.air = this.action = this.streak = this.combo = 0
    this.impact = false
  }
  private rejoin(player: RiderState) {
    // Limit shortcuts by actual distance ridden since the last mandatory stop.
    const from = this.course.stops[this.count - 1]?.d ?? 0
    const cap = Math.min(this.target.d, from + (this.distance - this.checkpointDistance) * 1.65 + 6)
    let best = 8
    for (const step of this.course.path) {
      if (step.d <= this.progress || step.d > cap) continue
      const gap = dist(player, step)
      if (gap < best) {
        this.progress = step.d
        best = gap
      }
    }
  }
  private navigate(player: RiderState) {
    const { course } = this
    if (!this.target) return
    const here = atDistance(course, this.progress)
    const next = atDistance(course, Math.min(this.progress + 9, this.target.d))
    if (dist(player, here) < 11) {
      const along = Math.cos(yawTo(here, next) - yawTo(here, player)) * dist(here, player)
      this.progress = Math.min(this.target.d, this.progress + Math.max(0, along))
    } else this.rejoin(player)
    const last = this.count + 1 === course.stops.length
    if (this.target.d - this.progress > 10 || dist(player, this.target) > 5.5) return
    if (last && this.setup.mode === 5 && this.objective < 3) return
    this.progress = this.target.d
    this.count++
    this.checkpointDistance = this.distance
    if (!last) return
    if (this.lap < this.laps) {
      this.lap++
      this.count = this.progress = 0
    } else if (![0, 4].includes(this.setup.mode)) this.outcome = 'complete'
  }
  private race(dt: number, player: RiderState) {
    const run = (this.lap - 1) * this.course.length + this.progress
    this.rank = 1
    for (const bot of this.bots) {
      if (bot.d < this.course.length * this.laps) advanceBot(bot, this.course, dt)
      if (bot.d > run) this.rank++
    }
    const { draft, collision } = slipstream(player, this.bots.filter(b => b.d < this.course.length * this.laps))
    this.draft = draft
    this.impact = collision && !player.crashed
  }
  private task(dt: number, s: RiderState) {
    if (this.objective === 3) return
    const id = this.challenge
    const active = [s.speed >= 32 / 3.6, s.airborne, s.wheelie > .4, s.tuck > .5 && s.speed > 2]
    this.hold = active[id] ? this.hold + dt : 0
    if (this.hold >= [.001, .3, 1, 2][id]) {
      this.objective++
      this.hold = 0
    }
  }
  private points(value: number) {
    this.combo = Math.min(this.combo + 1, 8)
    this.streak = 4
    this.bonus = Math.round(value * this.combo)
    this.score += this.bonus
  }
  private freestyle(dt: number, s: RiderState) {
    this.streak -= dt
    if (this.streak <= 0) this.combo = 0
    if (s.crashed) {
      this.air = this.combo = this.action = 0
      return
    }
    if (s.airborne) this.air += dt
    else {
      if (this.air > .2) this.points(this.air * 120 + Math.max(0, s.tricks - this.tricks) * 500)
      this.air = 0
      this.tricks = s.tricks
    }
    this.action = s.speed > 2 && s.wheelie > .4 ? this.action + dt : 0
    if (this.action > .8) {
      this.points(60)
      this.action = 0
    }
  }
  step(dt: number, player: RiderState) {
    if (this.outcome) return
    this.elapsed += dt
    this.distance += Math.max(0, player.distance - this.lastDistance)
    this.lastDistance = player.distance
    this.topSpeed = Math.max(this.topSpeed, player.speed)
    if (this.setup.mode === 1) this.race(dt, player)
    if (this.setup.mode === 4) this.freestyle(dt, player)
    if (this.setup.mode === 5) this.task(dt, player)
    this.navigate(player)
    if (!this.outcome && this.limit && this.elapsed >= this.limit) {
      this.outcome = this.setup.mode === 4 ? 'complete' : 'timeout'
    }
  }
  result(): RideRecord {
    return {
      setup: this.setup, date: Date.now(), time: this.elapsed, distance: this.distance,
      topSpeed: this.topSpeed, score: this.score, rank: this.rank, delivered: this.count,
      outcome: this.outcome ?? 'ended',
    }
  }
}
