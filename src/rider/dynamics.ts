import type { Input, RiderState, Surface, Weather } from './types.ts'

export const cycles = [
  { radius: .349, width: .033, base: 1.03, power: 5.85, drag: .015, turn: .94, grip: 1, rough: 1.4 },
  { radius: .363, width: .062, base: 1.14, power: 6.05, drag: .02, turn: 1.04, grip: 1.12, rough: .68 },
  { radius: .276, width: .056, base: .93, power: 6.6, drag: .027, turn: 1.25, grip: 1.07, rough: .97 },
  { radius: .341, width: .046, base: 1.09, power: 5.1, drag: .021, turn: .92, grip: 1.03, rough: 1.15 },
  { radius: .369, width: .121, base: 1.17, power: 5.7, drag: .026, turn: .9, grip: 1.18, rough: .39 },
]

const pavement: Record<Surface, { grip: number; rolling: number }> = {
  road: { grip: 1, rolling: .1 },
  grass: { grip: .66, rolling: .83 },
  sand: { grip: .56, rolling: 1.35 },
  snow: { grip: .51, rolling: 1.15 },
  dirt: { grip: .74, rolling: .57 },
  water: { grip: .32, rolling: 2.8 },
  ice: { grip: .26, rolling: .075 },
}

export const clamp = (n: number, l = 0, h = 1) => Math.min(h, Math.max(l, n))
export const smooth = (from: number, to: number, decay: number) => to + (from - to) * Math.exp(-decay)

interface Effort {
  weather: Weather
  wind: number
  bike: number
  tires: number
  dt: number
}

function traction(s: RiderState, opts: Effort) {
  const bike = cycles[opts.bike]
  const ground = pavement[s.surface]
  const open = s.surface === 'road'
  const frost = s.surface === 'ice' || s.surface === 'snow'
  const rubber = [1, open ? 1.04 : .83, open ? .97 : 1.17, frost ? 1.91 : .93][opts.tires]
  const wet = opts.weather === 'rain' ? .74 : opts.weather === 'snow' ? .84 : 1
  const grip = ground.grip * wet * rubber * bike.grip
  const resist = [1, open ? .72 : 1.16, open ? 1.28 : .76, frost ? .68 : 1.65][opts.tires]
  const rolling = ground.rolling * resist * (open ? 1 : bike.rough) + .015 * opts.tires
  return { grip, rolling }
}

function steering(s: RiderState, input: Input, opts: Effort) {
  const { dt } = opts
  const bike = cycles[opts.bike]
  const angle = clamp(input.steer, -1, 1)
  s.steer = smooth(s.steer, angle, dt * 7.5)
  const radius = bike.base * (1.45 + .083 * s.speed ** 2)
  const turn = s.steer * s.speed * bike.turn / radius
  const yawRate = turn * (s.airborne ? .23 : 1 - s.wheelie * .54)
  s.yaw += dt * yawRate
  const lean = Math.atan2(yawRate * s.speed, 9.81)
  s.lean = smooth(s.lean, lean + s.steer * .052, dt * 7)
}

function pedal(s: RiderState, input: Input, opts: Effort) {
  const { dt } = opts
  const effort = s.airborne ? 0 : clamp(input.pedal) * (1 - s.braking)
  const sprint = input.sprint && effort > 0
  const surge = 1 + (sprint ? .58 * clamp(s.stamina * 5) : 0)
  const expenditure = sprint ? -.102 : s.gliding ? -.07 : .12 - effort * .074
  s.stamina = clamp(s.stamina + dt * expenditure)
  s.pedaling = effort > .05
  const rpm = s.pedaling ? 30 + Math.min(87, s.speed * 5) * Math.sqrt(surge) : 0
  s.cadence = smooth(s.cadence, rpm, dt * 8)
  const weight = 1 + clamp(input.cargo ?? 0, 0, 120) / 58
  const drive = cycles[opts.bike].power * effort * surge / (1 + s.speed * .064)
  return drive / weight * (1 - s.tuck * .4)
}

// Accelerations in the bicycle's tangent frame. The tyre force budget is shared
// by braking and lateral grip. Excess lateral velocity survives as a skid.
export function forces(s: RiderState, input: Input, opts: Effort) {
  const { dt } = opts
  s.braking = clamp(input.brake)
  s.gliding = s.airborne && input.glide && s.speed > 4 && s.stamina > .01
  s.wingBrake = smooth(s.wingBrake, +input.wingBrake, dt * 6)
  s.tuck = smooth(s.tuck, +input.tuck, dt * 7)
  const lift = input.wheelie && !s.airborne && s.speed > 2 && s.braking < .1
  s.wheelie = smooth(s.wheelie, +lift, dt * 4)
  steering(s, input, opts)
  const { grip, rolling } = traction(s, opts)
  const wind = Math.max(0, s.speed + opts.wind)
  const profile = 1 - s.tuck * .39 - clamp(input.draft ?? 0) * .34
  const drag = wind ** 2 * (cycles[opts.bike].drag * profile + s.wingBrake * .045)
  const friction = s.airborne ? 0 : grip * 10.6
  const drive = Math.min(friction, pedal(s, input, opts))
  const resistance = drag + (s.airborne ? 0 : rolling + s.braking * friction + s.wingBrake)
  const grade = s.airborne ? 0 : s.grade
  const parked = s.speed < .035 && !s.airborne && input.pedal < .01
  const tangent = parked ? -s.speed / dt : drive - resistance - 9.81 * grade / (1 + grade * grade)
  const lateral = friction * Math.sqrt(1 - .86 * s.braking ** 2)
  return { tangent, lateral }
}
