import type { RiderState, BotState } from '../rider/types.ts'
import { type Course, atDistance, dist } from './route.ts'
import type { Setup } from './config.ts'

export interface Rival extends BotState {
  d: number
  lane: number
  pace: number
}
export function entrants(setup: Setup): Rival[] {
  return Array.from({ length: setup.mode === 1 ? setup.rivals : 0 }, (_, i) => ({
    x: 0, y: 0, z: 0, yaw: 0, speed: 0, d: -3 * Math.floor(i / 2),
    lane: (i % 2 ? 1 : -1) * (1.3 + (i % 3) * .55),
    pace: 8.3 + ((setup.seed + i * 19) % 31) / 8,
  }))
}

export function advanceBot(bot: Rival, course: Course, dt: number) {
  const prev = bot.yaw
  const p = atDistance(course, Math.max(0, bot.d) % course.length)
  const limit = bot.pace + Math.sin(bot.d * .035 + bot.lane) - p.pitch * 14
  bot.speed += Math.min(dt * 3, (Math.max(4, limit) - bot.speed) * dt * 2)
  const offset = bot.lane + .2 * Math.sin(bot.d / 27)
  const back = Math.min(0, bot.d)
  bot.x = p.x + Math.cos(p.yaw) * offset - Math.sin(p.yaw) * back
  bot.z = p.z - Math.sin(p.yaw) * offset - Math.cos(p.yaw) * back
  bot.y = p.y
  bot.yaw = p.yaw
  bot.pitch = p.pitch
  bot.lean = Math.max(-.35, Math.min(.35, Math.sin(p.yaw - prev) * 9))
  bot.d += bot.speed * dt
}

export function slipstream(player: RiderState, bots: Rival[]) {
  let draft = 0, collision = false
  for (const bot of bots) {
    const range = dist(bot, player)
    if (range > 12 || Math.abs(player.y - bot.y) > 1.4) continue
    const dx = bot.x - player.x, dz = bot.z - player.z
    const ahead = -Math.sin(player.yaw) * dx - Math.cos(player.yaw) * dz
    const lateral = Math.abs(Math.cos(player.yaw) * dx - Math.sin(player.yaw) * dz)
    const alignment = Math.cos(player.yaw - bot.yaw)
    if (range < 1.15 && lateral < .64 && Math.abs(player.speed - bot.speed * alignment) > 2.8) collision = true
    if (ahead > 0 && lateral < 1.5 && alignment > .8) draft = Math.max(draft, (1 - range / 12) * (1 - lateral / 1.5))
  }
  return { draft, collision }
}
