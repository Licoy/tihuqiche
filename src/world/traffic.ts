import { CatmullRomCurve3, Group, Mesh, MeshBasicMaterial, Vector3 } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { egg, pad, pipe, ring, Sculpt, sides, tau, type P } from '../rider/sculpt.ts'
import { randomSource, startFor, type Land, type Point } from './land.ts'
import type { Context } from './shared.ts'

const fleet = [0xe34c34, 0x005782, 0xeeeae0, 0xffb837, 0x273446, 0x458e8d]
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)

function circuit(land: Land, inset: number) {
  const opposite = 3 - inset
  const road = (n: number) => land.paths[n]
  const legs = [road(inset * 2 + 1), road(opposite * 2), road(opposite * 2 + 1), road(inset * 2)]
  const route: Vector3[] = []
  legs.forEach((path, i) => {
    const shared = (b: Point[]) => path.findIndex(p => b.some(q => q.x === p.x && q.z === p.z))
    const start = shared(legs[(i + 3) % 4]), end = shared(legs[(i + 1) % 4])
    if (start < 0 || end < 0) throw Error('城市路口没有共用道路节点')
    const dir = Math.sign(end - start)
    for (let j = start; j !== end; j += dir) {
      const p = path[j]
      if (distance(p, path[start]) < 4.7 || distance(p, path[end]) < 4.7) continue
      route.push(new Vector3(p.x, 0, p.z))
    }
  })
  const curve = new CatmullRomCurve3(route, true)
  curve.arcLengthDivisions = route.length * 5
  const length = curve.getLength()
  const origin = startFor(land)
  let near = 0, gap = Infinity
  for (let i = 0; i < length; i += 2) {
    const d = distance(origin, curve.getPointAt(i / length))
    if (d < gap) { gap = d; near = i }
  }
  return { curve, length, near }
}

interface Car {
  route: ReturnType<typeof circuit>
  dir: number
  tint: number
  cruise: number
  speed: number
  metres: number
  lane: number
  yaw: number
  pitch: number
  x: number
  y: number
  z: number
}

function locate(c: Car, land: Land) {
  const { curve, length } = c.route
  const at = (delta: number) => curve.getPointAt(((c.metres + delta * c.dir) % length + length) % length / length)
  const p = at(0), facing = at(1.16).sub(at(-1.16)).normalize()
  c.x = p.x - facing.z * c.lane
  c.z = p.z + facing.x * c.lane
  c.y = land.height(c.x, c.z) + .015
  const height = (d: number) => land.height(c.x + d * facing.x, c.z + d * facing.z)
  c.pitch = Math.atan2(height(1.24) - height(-1.24), 2.48)
  c.yaw = Math.atan2(-facing.x, -facing.z)
}

function move(c: Car, rider: Point, dt: number) {
  const sin = Math.sin(c.yaw), cos = Math.cos(c.yaw)
  const dx = rider.x - c.x, dz = rider.z - c.z
  const ahead = -dx * sin - dz * cos
  const lateral = dx * cos - dz * sin
  const yielding = ahead > -13 && ahead < 27 && Math.abs(lateral) < 3.04
  const passing = yielding ? (lateral > 0 ? .29 : 2.86) : 1.86
  c.lane += (passing - c.lane) * (1 - Math.exp(-dt * 2.9))
  const crawl = Math.abs(lateral) > 1.54 ? 3.76 : 0
  const limit = yielding ? Math.max(crawl, (ahead - 5.2) * .54) : c.cruise
  c.speed += Math.min(dt * 2.75, Math.max(-dt * 8.6, Math.min(limit, c.cruise) - c.speed))
  c.metres += c.dir * c.speed * dt
}

// The outer ring serves the coastal town and the inner ring crosses the city.
// Separate lane directions follow the same closed spline without end teleports.
export function simulateTraffic(land: Land, seed: number) {
  const random = randomSource(seed + land.map * 277)
  const cars: Car[] = []
  if (land.map === 3 || land.map === 5) for (const inset of [0, 1]) {
    const route = circuit(land, inset)
    const n = Math.round(route.length / (land.map === 3 ? 157 : 262))
    for (const dir of sides) {
      const cruise = 6.7 + random() * 2.13
      const start = route.near + 24 + random() * 12 + (dir > 0 ? 21 : 0)
      for (let i = 0; i < n; i++) {
        const c = {
          route, dir, tint: Math.floor(random() * fleet.length), cruise, speed: cruise,
          metres: start + route.length * i / n, lane: 1.86, x: 0, y: 0, z: 0, yaw: 0, pitch: 0,
        }
        locate(c, land)
        cars.push(c)
      }
    }
  }
  function tick(rider: Point, dt: number) {
    if (dt === 0) return
    const headways = cars.map(c => {
      let gap = Infinity
      for (const leader of cars) {
        if (leader === c || c.dir !== leader.dir || c.route !== leader.route) continue
        const l = c.route.length
        gap = Math.min(gap, ((leader.metres - c.metres) * c.dir % l + l) % l)
      }
      return Math.max(0, (gap - 6.4) * .7)
    })
    for (const [i, c] of cars.entries()) {
      c.speed = Math.min(c.speed, headways[i])
      move(c, rider, dt)
      locate(c, land)
    }
  }
  return { cars, tick }
}

function rounded(p: P, size: P, r: number) {
  return mergeVertices(new RoundedBoxGeometry(...size, 2, r)).translate(...p)
}

function coachwork(color: number) {
  const group = new Group(), s = new Sculpt()
  s.add(rounded([0, .557, 0], [1.71, .671, 3.94], .209), color, 'lacquer')
  s.add(rounded([0, .328, 0], [1.68, .245, 3.96], .108), 0x1e222b, 'rubber')
  const glass = rounded([0, 1.104, .222], [1.628, .685, 2.934], .196)
  const rim = glass.getAttribute('position')
  for (let i = 0; i < rim.count; i++) {
    const f = rim.getY(i) - .76
    rim.setX(i, rim.getX(i) * (1 - f * .193))
    rim.setZ(i, rim.getZ(i) + f * (rim.getZ(i) < 0 ? 1.08 : -.61))
  }
  glass.computeVertexNormals()
  s.add(glass, 0x25445d, 'glass')
  s.add(rounded([0, 1.414, .384], [1.31, .12, 1.788], .077), color, 'lacquer')
  s.add(pad([0, .536, -1.975], [.624, .095, .02]), 0x24292c, 'rubber')
  for (const d of sides) {
    s.add(pipe([d * .79, .84, .26], [d * .691, 1.42, .26], .054), 0x162630, 'rubber')
    s.add(pipe([d * .79, .84, -1.11], [d * .63, 1.41, -.481], .049), color, 'lacquer')
    s.add(egg([d * .898, .99, -.803], [.159, .067, .092], 12), color, 'lacquer')
    s.add(pad([d * .856, .768, .114], [.021, .049, .211]), 0xd5dfe6, 'alloy')
    s.add(pad([0, .418, d * 1.983], [.41, .113, .012]), 0xe9ebdf, 'alloy')
    for (const sign of sides) {
      const axle: P = [d * .822, .327, sign * 1.24]
      s.add(ring(axle, .24, .087, 20, 7), 0x11151d, 'rubber')
      s.add(pipe([d * .83, .327, axle[2]], [d * .885, .327, axle[2]], .17, .17, 18), 0x212531, 'rubber')
      s.add(ring([d * .889, .327, axle[2]], .163, .018, 20, 5), 0xcad4db, 'alloy')
    }
  }
  s.mount(group)
  return group
}

function rims() {
  const s = new Sculpt(), axle = new Group()
  for (const d of sides) for (let j = 0; j < 5; j++) {
    const spoke = pad([d * .889, .082, 0], [.016, .166, .037]).rotateX(j * tau / 5)
    s.add(spoke, 0xd5d9de)
  }
  s.mount(axle, false)
  return axle
}

function lamps(front: boolean) {
  const parts = sides.map(d => rounded([d * .558, .675, front ? -1.948 : 1.948], [.429, .101, .081], .04))
  const material = new MeshBasicMaterial({ color: front ? 0xfff1cc : 0xff3026, toneMapped: false })
  return new Mesh(mergeGeometries(parts), material)
}

export function traffic(ctx: Context) {
  if (ctx.map !== 3 && ctx.map !== 5) return
  const flow = simulateTraffic(ctx.land, ctx.seed)
  const bodies = fleet.map(coachwork), axle = rims(), beam = lamps(true), brake = lamps(false)
  const units = flow.cars.map(car => {
    const body = bodies[car.tint].clone()
    const wheels = sides.map(d => {
      const rim = axle.clone()
      rim.position.set(0, .327, d * 1.24)
      body.add(rim)
      return rim
    })
    const rear = brake.clone()
    rear.material = brake.material.clone()
    body.add(beam.clone(), rear)
    ctx.group.add(body)
    return { car, body, wheels, rear }
  })
  brake.material.dispose()
  let previous = 0
  ctx.animate.push((time, camera, rider) => {
    flow.tick(rider, time - previous)
    previous = time
    for (const { car, body, wheels, rear } of units) {
      body.visible = distance(car, camera.position) < 114 + ctx.quality * 21
      if (!body.visible) continue
      body.position.set(car.x, car.y, car.z)
      body.rotation.set(car.pitch, car.yaw, 0, 'YXZ')
      rear.material.color.setHex(car.speed < car.cruise - .3 ? 0xff1616 : 0xa42019)
      for (const wheel of wheels) wheel.rotation.x = -car.metres * car.dir / .327
    }
  })
}
