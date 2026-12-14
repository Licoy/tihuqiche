import { type Bone, PerspectiveCamera, Vector3 } from 'three'
import { clamp, smooth } from './dynamics.ts'
import type { RiderState, RiderWorld, ViewOptions } from './types.ts'

function obstruction(world: RiderWorld, focus: Vector3, eye: Vector3) {
  const count = Math.ceil(eye.distanceTo(focus) * 2.4)
  for (let i = 1; i <= count; i++) {
    const t = i / count
    const x = focus.x + (eye.x - focus.x) * t
    const z = focus.z + (eye.z - focus.z) * t
    const h = world.sample(x, z)
    if (h.blocked && focus.y + (eye.y - focus.y) * t < h.height + 3.2) {
      eye.lerp(focus, 1 - (i - 1) / count)
      break
    }
    const floor = h.height + .27
    if (focus.y + (eye.y - focus.y) * t < floor) eye.y = focus.y + (floor - focus.y) / t
  }
}

function angle(s: RiderState, o: ViewOptions, t: number) {
  const sin = Math.sin(t * .23), rise = s.grade
  const trail = 4.35 + .047 * s.speed
  switch (o.mode) {
    case 1: return { side: 0, back: -.82, up: 2.08, lead: 9, height: 1.16 + rise * 8 }
    case 2: return { side: .74, back: 3.36, up: .42, lead: 2.8, height: 1.24 + rise * 2.8 }
    case 3: return { side: 4.85, back: .49, up: 1.29, lead: .88, height: 1.04 }
    case 4: return { side: 1.76, back: 6.52, up: 10.35, lead: 3.35, height: .69 }
    case 5: return {
      side: 5.2 * Math.sin(t * .141), back: 5.65 * Math.cos(t * .141),
      up: 2.95 + 1.88 * sin, lead: .41, height: 1.15,
    }
    case 6: {
      const d = o.distance ?? 4, a = o.yaw ?? 0, b = o.pitch ?? 0
      return { side: d * Math.sin(a) * Math.cos(b), back: d * Math.cos(a) * Math.cos(b),
        up: 1.14 + d * Math.sin(b), lead: .17, height: 1.11 }
    }
    default: return { side: -.19, back: trail, up: 2.32 - rise * 3, lead: 1.67, height: 1.14 + rise * 1.67 }
  }
}

function shot(s: RiderState, o: ViewOptions, t: number) {
  const view = angle(s, o, t)
  if (o.mode === 1 || o.mode === 6) return view
  const { side, back, up } = view
  const yaw = Math.atan2(side, back) + (o.yaw ?? 0)
  const flat = Math.hypot(side, back)
  const pitch = clamp(Math.atan2(up - 1.1, flat) + (o.pitch ?? 0), -.68, 1.51)
  const radius = Math.hypot(flat, up - 1.1) * ((o.distance ?? 4.8) / 4.8)
  const range = radius * Math.cos(pitch)
  return { ...view, side: range * Math.sin(yaw), back: range * Math.cos(yaw), up: 1.1 + radius * Math.sin(pitch) }
}

export function createView(world: RiderWorld, s: RiderState, head: () => Bone) {
  let clock = 0, previous = -1, yaw = 0, transition = 0
  const focus = new Vector3(), eye = new Vector3(), goal = new Vector3(), target = new Vector3()

  function intro(camera: PerspectiveCamera, weight: number) {
    const portrait = camera.aspect < 1.08
    const t = Math.tan(43.5 * Math.PI / 360)
    const fill = portrait ? Math.min(.429, camera.aspect * .847) : Math.min(.628, camera.aspect * .394)
    const d = 2.24 / (2 * t * fill)
    const direction = 1.924 + .053 * Math.sin(clock * .173)
    const offset = portrait ? -.084 : Math.min(.28, .46 / camera.aspect)
    const lift = 1.62 + .079 * Math.sin(clock * .24)
    camera.fov += (43.5 - camera.fov) * weight
    const a = weight * direction + s.yaw
    const dist = d * weight + (1 - weight) * (4.35 + .047 * s.speed)
    const y = s.y + lift * weight + (1 - weight) * (2.32 - s.grade * 3)
    const z = s.z + dist * Math.cos(a) - .21 * weight
    camera.position.set(s.x + dist * Math.sin(a) - .19 * (1 - weight), y, z)
    target.set(s.x, s.y + (portrait ? .989 : 1.071), s.z - .21)
    camera.lookAt(target.lerp(focus, 1 - weight))
    camera.rotateY(Math.atan(offset * camera.aspect * t) * weight)
  }

  function ride(camera: PerspectiveCamera, o: ViewOptions, dt: number) {
    const snap = o.mode !== previous || o.mode === 1 || o.mode === 6
    const v = shot(s, o, clock)
    const turn = Math.atan2(Math.sin(s.yaw - yaw), Math.cos(s.yaw - yaw))
    yaw = snap ? s.yaw : smooth(yaw, yaw + turn, dt * 10)
    const sin = Math.sin(yaw), cos = Math.cos(yaw)
    target.set(s.x - sin * v.lead, s.y + v.height, s.z - cos * v.lead)
    goal.set(s.x + cos * v.side + sin * v.back, s.y + v.up, s.z - sin * v.side + cos * v.back)
    if (o.mode === 1) {
      head().localToWorld(goal.set(0, .138, -.393))
    }
    const shake = o.shake !== false && !s.airborne && o.mode !== 6
    if (shake) goal.y += .011 * Math.sin(clock * 41) * clamp(s.speed / 11) * (s.surface === 'road' ? .4 : 1.74)
    eye.lerp(goal, snap ? 1 : 1 - Math.exp(-dt * 22))
    focus.lerp(target, snap ? 1 : 1 - Math.exp(-dt * 19))
    camera.position.copy(eye)
    if (o.mode !== 1) obstruction(world, focus, camera.position)
    camera.lookAt(focus)
    if (o.mode === 1) {
      camera.rotateY(o.yaw ?? 0)
      camera.rotateX(-(o.pitch ?? 0))
    }
    camera.rotateZ(s.lean * (o.mode === 1 ? .43 : o.mode === 0 ? .08 : 0))
    const boost = o.dynamicFov === false || o.mode === 6 ? 0 : clamp(s.speed / 18) * 10
    const zoom = o.mode === 1 ? clamp((o.distance ?? 4.8) / 4.8, .52, 1.53) : 1
    const fov = (o.fov ?? (o.mode === 1 ? 76 : 60)) * zoom + boost
    camera.fov = snap ? fov : smooth(camera.fov, fov, dt * 4)
  }

  function view(camera: PerspectiveCamera, o: ViewOptions, dt: number) {
    clock += dt
    if (o.intro) {
      transition = 1
      intro(camera, 1)
    } else {
      transition = o.mode === 0 && !o.race ? Math.max(0, transition - dt / 1.24) : 0
      ride(camera, o, dt)
      if (transition) intro(camera, transition * transition * (3 - 2 * transition))
    }
    previous = o.intro ? -1 : o.mode
    camera.far = 1800
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
  }
  return Object.assign(view, { reset() { previous = -1 } })
}
