import { Group, SpotLight } from 'three'
import { cycles } from './dynamics.ts'
import { egg, joint, loft, pad, pipe, ring, Sculpt, sides, tau, thread, type P } from './sculpt.ts'
import type { Outfit } from './types.ts'

const black = 0x141923, steel = 0xbbc5c6, brass = 0xdaa35c
export const crank: P = [0, .338, .052]
export const throwLength = .162

function rubber(s: Sculpt, outfit: Outfit, low: boolean) {
  const bike = cycles[outfit.bike]
  const tread = outfit.tires
  const w = bike.width * [1, .82, 1.24, 1.16][tread] * .5
  const radius = bike.radius - w
  const rings = low ? 32 : 88
  const wall = outfit.bike === 3 ? 0xf9eac0 : tread === 1 ? 0x754533 : 0x303443
  s.add(ring([0, 0, 0], radius, w, rings, low ? 6 : 14), 0x171b23, 'rubber')
  for (const d of sides) {
    s.add(ring([d * w * .87, 0, 0], radius - w * .38, w * .15, rings, 5), wall, 'rubber')
    if (!low) s.add(ring([d * w * .9, 0, 0], radius - w * .146, .00165, rings, 4), 0xa5a9a4, 'rubber')
  }
  if (low || tread === 1 || (!tread && ![1, 4].includes(outfit.bike))) return
  for (let i = 0; i < 68; i++) {
    const x = (i % 2 - .5) * w
    const lug = pad([x, bike.radius - .002, 0], [w * .9, .009, .017]).rotateX(i * tau / 68)
    s.add(lug, tread === 3 && i % 4 < 2 ? steel : black, 'rubber')
  }
}

function wheel(parent: Group, o: Outfit, low: boolean) {
  const hub = joint(parent)
  const { radius, width } = cycles[o.bike]
  const r = radius - width * [1, .82, 1.24, 1.16][o.tires] - .009
  const s = new Sculpt()
  rubber(s, o, low)
  const rings = low ? 32 : 72
  const rim = o.bike === 3 ? steel : black
  s.add(ring([0, 0, 0], r, .014, rings), rim, 'alloy')
  if (o.bike === 0) s.add(ring([0, 0, 0], r - .017, .011, rings), 0x232936, 'alloy')
  s.add(pipe([-.066, 0, 0], [.066, 0, 0], .022), steel, 'alloy')
  for (const d of sides) {
    s.add(ring([d * .038, 0, 0], .025, .009, 14), black, 'alloy')
    s.add(ring([d * .012, 0, 0], r + .001, .0022, rings, 4), steel, 'alloy')
    const spokes = low ? 9 : o.bike === 0 ? 13 : 17
    for (let i = 0; i < spokes; i++) {
      const t = (i + .25 * d) * tau / spokes
      const angle = t + (i % 2 ? .77 : -.77)
      s.add(pipe([d * .038, .024 * Math.cos(angle), .024 * Math.sin(angle)],
        [0, r * Math.cos(t), r * Math.sin(t)], .00148, .00148, 4), 0x89959f, 'alloy')
    }
  }
  if (!low) {
    s.add(ring([-.048, 0, 0], .076, .009, 40), steel, 'alloy')
    s.add(pipe([0, r, 0], [0, r - .046, 0], .003), steel, 'alloy')
    for (let i = 0; i < 6; i++) {
      s.add(pad([-.048, .046, 0], [.006, .06, .008]).rotateX(i * tau / 6), steel, 'alloy')
    }
  }
  s.mount(hub, !low)
  return hub
}

function chain(s: Sculpt, bike: number) {
  const { base, radius } = cycles[bike]
  for (let i = 0; i < 6; i++) {
    s.add(ring([.044 + i * .005, radius, base / 2], .064 - i * .006, .005, 26), steel, 'alloy')
  }
  const link: P[] = [[.064, radius - .044, base / 2], [.064, .22, base / 2 - .023], [.064, .24, .052]]
  for (const d of sides) {
    const a: P = [.064, radius + .044 * d, base / 2]
    const b: P = [.064, .338 + .098 * d, .052]
    if (d === 1) s.add(pipe(a, b, .005), steel, 'alloy')
    else s.add(thread(link, .005), steel, 'alloy')
  }
  s.add(ring([.064, .22, base / 2 - .023], .025, .006, 18), black, 'alloy')
  s.add(pipe([.068, radius, base / 2], [.068, .22, base / 2 - .023], .014), black, 'alloy')
}

function pedals(group: Group, low: boolean) {
  const spin = joint(group, crank)
  const s = new Sculpt()
  s.add(ring([.064, 0, 0], .091, .009), steel, 'alloy')
  s.add(ring([.064, 0, 0], .075, .008), black, 'alloy')
  const plates = []
  for (let i = 0; i < 5; i++) s.add(pad([.064, .048, 0], [.009, .077, .012]).rotateX(i * tau / 5), black, 'alloy')
  for (const d of sides) {
    s.add(pipe([d * .081, 0, 0], [d * .081, d * throwLength, 0], .021, .015), black, 'alloy')
    s.add(pipe([d * .08, d * throwLength, 0], [d * .178, d * throwLength, 0], .009), steel, 'alloy')
    const plate = joint(spin, [d * .133, d * throwLength, 0])
    const platform = new Sculpt()
    platform.add(pad([0, 0, 0], [.1, .024, .085]), 0x1d2128)
    platform.add(pad([d * .051, 0, 0], [.004, .014, .062]), brass)
    platform.mount(plate, !low)
    plates.push(plate)
  }
  s.mount(spin, !low)
  return { spin, plates }
}

function frame(s: Sculpt, o: Outfit, low: boolean) {
  const { radius, base } = cycles[o.bike]
  const top: P = [0, o.bike === 2 ? .594 : .818, .183]
  const stem: P = [0, .839, -.388]
  const down: P = [0, .716, -.422]
  const tube = o.bike === 3 ? .017 : .024
  s.add(pipe(crank, top, tube), o.color, 'lacquer')
  s.add(pipe(crank, down, tube * 1.44, tube * 1.19), o.color, 'lacquer')
  if (o.bike === 3) s.add(thread([top, [0, .54, .02], [0, .57, -.27], stem], .016), o.color, 'lacquer')
  else s.add(pipe(top, stem, tube * .78, tube * 1.13), o.color, 'lacquer')
  s.add(pipe(down, stem, .036), o.color, 'lacquer')
  s.add(pipe([-.047, .338, .052], [.047, .338, .052], .042), black, 'alloy')
  for (const d of sides) {
    const axle: P = [d * .068, radius, base / 2]
    s.add(pipe(axle, [d * .032, .338, .052], .013, .018), o.color, 'lacquer')
    s.add(pipe(axle, top, .011), o.color, 'lacquer')
    s.add(egg([d * .071, radius, base / 2], [.009, .014, .014], 10), steel, 'alloy')
  }
  const leather = o.bike === 3 ? 0x7d4326 : black
  s.add(pipe(top, [0, .945, .213], .015), black, 'alloy')
  s.add(egg([0, .954, .212], [.097, .037, .103], 16), leather, 'rubber')
  s.add(egg([0, .949, .096], [.041, .023, .11], 12), leather, 'rubber')
  if (low) return
  chain(s, o.bike)
  s.add(egg([0, .779, .198], [.026, .016, .034], 12), 0xfe310d, 'glass')
  s.add(pipe([0, .424, -.053], [0, .595, -.261], tube * 1.56, tube * 1.41), 0xfff0ce, 'lacquer')
  s.add(pipe([0, .443, -.076], [0, .452, -.087], tube * 1.59), black, 'lacquer')
}

function handlebars(s: Sculpt, bike: number, low: boolean) {
  const road = bike === 0
  const width = road ? .212 : .33
  for (const d of sides) {
    const x = d * width
    const grip: P[] = road
      ? [[x, .115, -.077], [x, .09, -.164], [x, 0, -.171], [x, -.043, -.077], [x, -.028, -.034]]
      : [[x * .61, .144, -.05], [x, .148, bike === 3 ? .096 : -.024]]
    s.add(thread([[0, .11, -.101], [x * .5, .11, -.095], grip[0]], .015), black, 'alloy')
    s.add(thread(grip, .019), bike === 3 ? 0x855324 : black, 'rubber')
    if (low) continue
    const h = road ? .12 : .139
    const z = road ? -.158 : -.045
    s.add(thread([[x * .9, h, z], [x, h - .015, z - .048], [x, h - .096, z - .045]], .009), steel, 'alloy')
    s.add(thread([[x * .88, h, z], [x * .71, .05, -.154], [d * .069, -.132, -.114], [d * .032, -.184, -.056]], .003), black, 'rubber')
  }
}

function fork(group: Group, o: Outfit, low: boolean) {
  const { radius, base } = cycles[o.bike]
  const jointHead = joint(group, [0, .839, -.388])
  const s = new Sculpt()
  s.add(pipe([0, 0, 0], [0, .099, .03], .022), black, 'alloy')
  s.add(pipe([0, .099, .03], [0, .11, -.101], .018), black, 'alloy')
  for (const d of sides) {
    const axle: P = [d * .069, radius - .839, .388 - base / 2]
    const upper: P = [d * .04, -.118, -.032]
    s.add(pipe(axle, upper, .013, .024), o.color, 'lacquer')
    if (o.bike === 1 || o.bike === 4) {
      s.add(pipe([d * .057, -.298, -.076], upper, .025, .024), brass, 'alloy')
    }
    s.add(pipe(upper, [0, -.107, -.028], .027), o.color, 'lacquer')
  }
  handlebars(s, o.bike, low)
  if (o.light) {
    const color = [0, 0xffe6bc, 0xd8f3ff, 0xffae33][o.light]
    s.add(pipe([0, .063, -.086], [0, .063, -.17], .026, .042), black, 'alloy')
    s.add(egg([0, .063, -.169], [.04, .04, .016]), color, 'glass')
    if (!low) {
      const beam = new SpotLight(color, 65, 24, .31, .55)
      beam.position.set(0, .06, -.19)
      beam.target.position.set(0, -1.05, -7)
      jointHead.add(beam, beam.target)
    }
  }
  s.mount(jointHead, !low)
  const front = wheel(jointHead, o, low)
  front.position.set(0, radius - .839, .388 - base / 2)
  return { jointHead, front }
}

export function bicycle(group: Group, o: Outfit, low: boolean) {
  const { radius, base } = cycles[o.bike]
  const body = new Sculpt()
  frame(body, o, low)
  body.mount(group, !low)
  const rear = wheel(group, o, low)
  rear.position.set(0, radius, base / 2)
  const { jointHead, front } = fork(group, o, low)
  const { spin, plates } = pedals(group, low)
  return (angle: number, distance: number, steer: number) => {
    front.rotation.x = rear.rotation.x = -distance / radius
    jointHead.rotation.y = steer
    spin.rotation.x = -angle
    for (const plate of plates) plate.rotation.x = angle
  }
}
