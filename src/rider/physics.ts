import RAPIER from '@dimforge/rapier3d-compat'
import { clamp, cycles, forces, smooth } from './dynamics.ts'
import type { Input, RiderOptions, RiderState, RiderWorld, Spawn } from './types.ts'

let ready: Promise<void> | undefined
const turn = Math.PI * 2
const rise = .032

function initial(p: Spawn): RiderState {
  return {
    ...p, y: 0, speed: 0, distance: 0, stamina: 1, surface: 'road', lean: 0, pitch: 0,
    crashed: false, airborne: false, gliding: false, grade: 0, slip: 0, steer: 0,
    altitude: 0, verticalSpeed: 0, cadence: 0, wheelie: 0, spin: 0, tricks: 0, tuck: 0,
    wingBrake: 0, braking: 0, frontContact: true, rearContact: true, pedaling: false,
  }
}

function track(world: RiderWorld, p: Spawn, base: number) {
  const dx = Math.sin(p.yaw) * base / 2
  const dz = Math.cos(p.yaw) * base / 2
  const front = world.sample(p.x - dx, p.z - dz)
  const rear = world.sample(p.x + dx, p.z + dz)
  const grade = (front.height - rear.height) / base
  const height = (front.height + rear.height) * .5
  const blocked = front.blocked || rear.blocked
  return { front, rear, grade, height, blocked }
}

export async function createDynamics(opts: Omit<RiderOptions, 'scene' | 'quality'>) {
  ready ??= RAPIER.init()
  await ready
  const physics = new RAPIER.World({ x: 0, y: -9.81, z: 0 })
  const body = physics.createRigidBody(
    RAPIER.RigidBodyDesc.dynamic().lockRotations().setCanSleep(false).setAdditionalMass(58),
  )
  body.recomputeMassPropertiesFromColliders()
  const s = initial(opts.world.spawn)
  let { outfit, weather } = opts
  let jump = false, trick = false, spinning = false
  let elapsed = 0, recovery = 0, mark = 0
  let safe = { ...opts.world.spawn }, last = { ...safe }

  function place(p: Spawn) {
    const ground = track(opts.world, p, cycles[outfit.bike].base)
    s.x = p.x
    s.z = p.z
    s.yaw = p.yaw
    s.y = ground.height
    s.surface = ground.rear.surface
    s.grade = ground.grade
    s.pitch = Math.atan(ground.grade)
    body.setTranslation({ x: s.x, y: s.y, z: s.z }, true)
    body.setLinvel({ x: 0, y: 0, z: 0 }, true)
  }

  function reset(p: Spawn) {
    Object.assign(s, initial(p))
    safe = { x: p.x, z: p.z, yaw: p.yaw }
    last = safe
    mark = elapsed = recovery = 0
    jump = trick = spinning = false
    place(p)
  }

  function crash() {
    if (s.crashed) return
    s.crashed = true
    s.speed = s.slip = s.verticalSpeed = s.cadence = s.spin = 0
    s.gliding = s.pedaling = spinning = false
    recovery = 1.55
  }

  function recover(dt: number) {
    recovery -= dt
    s.lean = smooth(s.lean, Math.sign(s.lean || 1) * 1.35, dt * 8)
    s.y = smooth(s.y, s.y - s.altitude, dt * 7)
    s.altitude *= Math.exp(-dt * 7)
    if (recovery > 0) return
    const { distance, stamina, tricks } = s
    Object.assign(s, initial(safe), { distance, stamina, tricks })
    place(safe)
    last = safe
    mark = distance
  }

  function manoeuvres(dt: number, input: Input) {
    if (input.jump && !jump && !s.airborne && s.stamina > .065) {
      const kick = outfit.bike === 2 ? 4.65 : 3.95
      body.applyImpulse({ x: 0, y: body.mass() * kick, z: 0 }, true)
      s.airborne = true
      s.stamina -= .065
    }
    if (input.trick && !trick && s.airborne && !spinning) spinning = true
    if (spinning) {
      s.spin += dt * turn / .59
      if (s.spin >= turn) {
        s.spin = 0
        spinning = false
        s.tricks++
      }
    }
    jump = input.jump
    trick = input.trick
  }

  function integrate(dt: number, input: Input) {
    const wind = .55 * Math.cos(elapsed * .37 + opts.seed) + (weather === 'rain' ? 1.25 : 0)
    const f = forces(s, input, { dt, weather, wind, bike: outfit.bike, tires: outfit.tires })
    const sin = Math.sin(s.yaw), cos = Math.cos(s.yaw)
    const v = body.linvel()
    const forward = Math.max(0, -v.x * sin - v.z * cos + f.tangent * dt)
    const side = v.x * cos - v.z * sin
    const slip = side - clamp(side, -f.lateral * dt, f.lateral * dt)
    const lift = s.gliding ? clamp(s.speed ** 2 * .082 - v.y * 1.82, 0, 14) : 0
    body.setLinvel({
      x: -forward * sin + slip * cos, z: -forward * cos - slip * sin, y: v.y + lift * dt,
    }, true)
    physics.timestep = dt
    physics.step()
    s.speed = forward
    s.slip = slip
  }

  function contact(dt: number) {
    const pos = body.translation()
    const v = body.linvel()
    const base = cycles[outfit.bike].base
    const road = track(opts.world, { ...pos, yaw: s.yaw }, base)
    if (road.blocked && pos.y < road.height + 2.2) return crash()
    const vertical = road.grade * s.speed
    const height = Math.max(0, pos.y - road.height)
    const landing = height < rise && v.y - vertical < .52
    if (landing && s.airborne && (vertical - v.y > 10 || (s.spin > 1 && s.spin < 5.2))) return crash()
    if (landing) {
      body.setTranslation({ x: pos.x, y: road.height, z: pos.z }, true)
      body.setLinvel({ x: v.x, y: vertical, z: v.z }, true)
      s.gliding = false
      spinning = false
      s.spin = 0
    }
    s.airborne = !landing
    s.altitude = landing ? 0 : height
    s.verticalSpeed = landing ? vertical : v.y
    s.grade = road.grade
    s.surface = road.rear.surface
    const desired = landing ? Math.atan(s.grade) : Math.atan2(v.y, Math.max(9, s.speed)) * .7
    s.pitch = smooth(s.pitch, desired, dt * (landing ? 25 : 4))
    const offset = Math.sin(s.pitch) * base / 2
    s.y = road.height + s.altitude
    s.frontContact = landing && s.wheelie < .1 && s.y + offset < road.front.height + rise
    s.rearContact = landing && s.y - offset < road.rear.height + rise
    s.distance += Math.hypot(pos.x - s.x, pos.z - s.z)
    s.x = pos.x
    s.z = pos.z
    // A transverse slide exceeding the recoverable drift angle breaks balance.
    if (landing && Math.abs(s.slip) > clamp(s.speed * .5, 3.8, 6.3)) return crash()
    if (landing && s.distance - mark > 3 && Math.abs(s.slip) < 1) {
      safe = last
      last = { x: s.x, z: s.z, yaw: s.yaw }
      mark = s.distance
    }
  }

  function step(dt: number, input: Input) {
    if (!Number.isFinite(dt) || dt < 0) throw new RangeError('骑行步长必须为非负有限数')
    const count = Math.ceil(dt * 90)
    for (let i = 0; i < count; i++) {
      const h = dt / count
      elapsed += h
      if (s.crashed) recover(h)
      else {
        manoeuvres(h, input)
        integrate(h, input)
        contact(h)
      }
    }
  }

  reset(opts.world.spawn)
  return {
    state: s, step, reset, crash,
    setOutfit(next: typeof outfit) { outfit = next },
    setWeather(next: typeof weather) { weather = next },
    dispose() { physics.free() },
  }
}
