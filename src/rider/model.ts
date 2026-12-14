import { Bone, Group, Mesh, type Scene, Vector3 } from 'three'
import { contactShade } from './spray.ts'
import { bicycle, crank, throwLength } from './bicycle.ts'
import { clamp, cycles, smooth } from './dynamics.ts'
import { face } from './face.ts'
import { backbone, torso, wing } from './plumage.ts'
import { egg, joint, pigments, loft, pipe, release, Sculpt, sides, tau, thread, type P } from './sculpt.ts'
import type { Bot, BotState, Outfit, RiderState } from './types.ts'

function webbedFoot(low: boolean) {
  const part = new Group()
  const s = new Sculpt()
  s.add(loft([
    [-.213, -.005, 0, 0], [-.186, .004, .076, .012], [-.134, .011, .073, .015],
    [-.05, .017, .042, .022], [.012, .032, .027, .027], [.033, .035, 0, 0],
  ], low ? 8 : 16, low ? 1 : 3), 0xff9023, 'silk')
  for (const d of [-1, 0, 1]) {
    const toe: P = [d * .079, .01, -.227 + .029 * Math.abs(d)]
    s.add(thread([[0, .03, -.018], [d * .051, .025, -.138], toe], .011), 0xea6e1d, 'silk')
    if (!low) s.add(egg(toe, [.008, .01, .016], 8), 0x844022, 'silk')
  }
  s.add(egg([0, .031, 0], [.033, .034, .038], 12), 0xea842a, 'silk')
  s.mount(part, !low)
  return part
}

function contourThigh(s: Sculpt, low: boolean) {
  const shape = loft([
    [-.18, 0, 0, 0], [.05, 0, .107, .112], [.34, 0, .116, .117],
    [.65, 0, .089, .095], [.849, 0, .047, .057], [.91, 0, 0, 0],
  ], low ? 8 : 20, low ? 1 : 4).rotateX(-Math.PI / 2)
  s.add(shape, 0xe9e9e5, 'wing')
  if (low) return
  for (let i = 0; i < 19; i++) {
    const ply = loft([
      [.283, .091, 0, 0], [.484, .096, .022, .021], [.682, .079, .023, .017],
      [.84 + Math.sin(i * 4.5) * .058, .042, 0, .002],
    ], 8, 2).rotateX(-Math.PI / 2).rotateY(tau * i / 19)
    s.add(ply, i % 3 ? 0xdddfe1 : 0xf3f2ed, 'wing')
  }
}

function leg(hip: Bone, side: number, low: boolean) {
  const upper = new Group(), shin = new Group(), foot = webbedFoot(low)
  hip.add(upper, shin, foot)
  const thigh = new Sculpt(), ankle = new Sculpt()
  contourThigh(thigh, low)
  thigh.add(pipe([0, .53, 0], [0, 1, 0], .044, .031), 0xe4892a)
  thigh.mount(upper, !low)
  ankle.add(pipe([0, 0, 0], [0, 1, 0], .033, .023), 0xe57d26)
  ankle.add(egg([0, .971, 0], [.031, .092, .035], 10), 0xe5802b)
  ankle.add(egg([0, 0, 0], [.037, .099, .039], 10), 0xe58523)
  if (!low) for (let i = 0; i < 13; i++) {
    ankle.add(egg([0, .3 + i * .05, 0], [.03 - .0005 * i, .018, .031 - .0005 * i], 8), 0xffad48)
  }
  ankle.mount(shin, !low)
  const axis = new Vector3(0, 1, 0), knee = new Vector3(), lower = new Vector3()
  return (angle: number, lift: number) => {
    const y = crank[1] + throwLength * Math.cos(angle) * side - hip.position.y + .024 - lift
    const z = crank[2] - throwLength * Math.sin(angle) * side - hip.position.z + .079
    const span = Math.hypot(y, z)
    const bend = Math.sqrt(Math.max(.003, .465 ** 2 - span ** 2 / 4))
    knee.set(0, y * .5 - bend * z / span, z * .5 + bend * y / span)
    lower.set(0, y + .031, z).sub(knee)
    foot.position.set(0, y, z)
    foot.rotation.x = .035 - .067 * Math.cos(angle) * side
    shin.position.copy(knee)
    upper.scale.y = knee.length()
    shin.scale.y = lower.length()
    upper.quaternion.setFromUnitVectors(axis, knee.normalize())
    shin.quaternion.setFromUnitVectors(axis, lower.normalize())
  }
}

export function pelican(o: Outfit, low: boolean) {
  const rig = backbone(low)
  const body = new Group()
  rig.root.add(body)
  const s = new Sculpt()
  torso(s, o, low)
  s.mount(body, !low)
  const eyes = face(rig.head, o, low)
  const wings = sides.map((d, i) => wing(rig.wings[i], d, low))
  const legs = sides.map((d, i) => leg(rig.legs[i], d, low))
  let spread = 0
  function pose(clock: number, angle: number, p: BotState & Partial<RiderState>, dt: number) {
    const lift = .008 * Math.cos(2 * angle) + .008 * Math.sin(clock * 2.8)
    rig.root.position.y = lift
    const blink = Math.max(.04, clamp((1 - Math.cos(clock * 1.68 - 3.4)) * 62))
    for (const eye of eyes) eye.scale.y = blink
    const look = (p.steer ?? 0) * .55 + Math.sin(clock * .9) * .084 - .14 * (1 - clamp(p.speed / 3))
    rig.neck.rotation.set(-.04 * Math.sin(clock * 2.8) - .55 * (p.tuck ?? 0), look * .35, 0)
    rig.head.rotation.set(.05 * Math.sin(clock * 1.9) + .27 * (p.tuck ?? 0), look * .65, -(p.lean ?? 0) * .52)
    spread = smooth(spread, p.gliding ? 1 : p.wingBrake ?? 0, dt * 9)
    for (let i = 0; i < 2; i++) {
      const beat = .027 * Math.sin(clock * 2.5) + spread * (.27 + .188 * Math.sin(clock * 5))
      rig.wings[i].rotation.z = sides[i] * beat
      wings[i].rotation.set(0, spread * 1.44, spread * (p.gliding ? 1.27 : .39))
      wings[i].scale.z = 1 + .68 * spread
      legs[i](angle, lift)
    }
  }
  return { ...rig, pose }
}

export function model(scene: Scene, outfit: Outfit, low = false) {
  const root = new Group()
  root.name = low ? 'Pelican • pacer' : 'Pelican • rider'
  scene.add(root)
  const pivot = joint(root)
  const bike = bicycle(pivot, outfit, low)
  const bird = pelican(outfit, low)
  pivot.add(bird.skin)
  bird.skin.castShadow = true
  let clock = 0, angle = 1.96, travelled = 0
  const rear = cycles[outfit.bike].base * .5
  function pose(p: BotState & Partial<RiderState>, dt: number) {
    clock += dt
    angle += (p.cadence ?? p.speed * 8) * dt * tau / 60
    travelled += p.speed * dt
    const wheelie = (p.wheelie ?? 0) * .62
    root.position.set(p.x, p.y, p.z)
    root.rotation.set(0, p.yaw + (p.spin ?? 0), 0)
    pivot.position.set(0, rear * Math.sin(wheelie), rear * (1 - Math.cos(wheelie)))
    pivot.rotation.set((p.pitch ?? 0) + wheelie, 0, p.lean ?? 0, 'XZY')
    bike(angle, travelled, (p.steer ?? 0) * .39 / (1 + p.speed * .135))
    bird.pose(clock, angle, p, dt)
  }
  return {
    pose, root, head: bird.head,
    weather(raining: boolean) {
      bird.skin.material.roughness = raining ? .47 : .8
      bird.skin.traverse(node => {
        if (!(node instanceof Mesh) || !['down', 'wing', 'bill'].includes(node.name)) return
        const base = pigments[node.name as keyof typeof pigments][0]
        node.material.roughness = base * (raining ? .59 : 1)
      })
    },
    dispose() {
      bird.skin.skeleton.dispose()
      release(root)
    },
  }
}

export function createBot(scene: Scene, outfit: Outfit): Bot {
  const figure = model(scene, outfit, true)
  const shade = contactShade()
  scene.add(shade.mesh)
  return {
    pose(p, dt) {
      figure.pose(p, dt)
      shade.apply(p, outfit.bike)
    },
    dispose() {
      shade.mesh.removeFromParent()
      shade.mesh.material.dispose()
      shade.mesh.geometry.dispose()
      figure.dispose()
    },
  }
}
