import {
  BoxGeometry, BufferGeometry, CatmullRomCurve3, Color, CylinderGeometry, Float32BufferAttribute,
  Group, Mesh, MeshStandardMaterial, Quaternion, SphereGeometry, TorusGeometry, TubeGeometry, Vector3,
} from 'three'
import { finish as applyFinish } from './finish.ts'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export type P = [x: number, y: number, z: number]
type Station = [z: number, y: number, width: number, depth: number, x?: number]
type Paint = number | string | ((x: number, y: number, z: number) => Color)
export const tau = Math.PI * 2
export const sides = [-1, 1]

export function egg(p: P, size: P, segments = 20) {
  return new SphereGeometry(1, segments, Math.ceil(segments * .68)).scale(...size).translate(...p)
}

export function pad(p: P, size: P) {
  return new BoxGeometry(...size).translate(...p)
}

export function pipe(from: P, to: P, radius: number, end = radius, sides = 10) {
  const a = new Vector3(...from), b = new Vector3(...to)
  const d = b.clone().sub(a)
  const dir = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), d.clone().normalize())
  const mid = a.lerp(b, .5)
  return new CylinderGeometry(end, radius, d.length(), sides)
    .applyQuaternion(dir).translate(mid.x, mid.y, mid.z)
}

export function thread(curve: P[], radius: number, sides = 6) {
  const path = new CatmullRomCurve3(curve.map(p => new Vector3(...p)))
  return new TubeGeometry(path, curve.length * 3, radius, sides)
}

// Mounted about a transverse axle, as are the hubs, brake rotors and chainrings.
export function ring(center: P, radius: number, gauge: number, segments = 40, sides = 8) {
  return new TorusGeometry(radius, gauge, sides, segments).rotateY(Math.PI / 2).translate(...center)
}

function sample(stations: Station[], t: number) {
  const i = Math.floor(t), f = t - i, max = stations.length - 1
  const p = stations[Math.max(0, i - 1)], a = stations[i]
  const b = stations[Math.min(max, i + 1)], q = stations[Math.min(max, i + 2)]
  return [0, 1, 2, 3, 4].map(k => {
    const from = a[k] ?? 0, to = b[k] ?? 0
    const l = (to - (p[k] ?? 0)) * .5, r = ((q[k] ?? 0) - from) * .5
    return from + f * (l + f * (3 * (to - from) - 2 * l - r + f * (2 * (from - to) + l + r)))
  })
}

// Closed cross sections along the local spine. Shared seam vertices avoid a split highlight.
export function loft(stations: Station[], sides = 24, steps = 4) {
  const pos: number[] = [], faces: number[] = []
  for (let i = 0; i <= steps * (stations.length - 1); i++) {
    const [z, y, width, depth, x] = sample(stations, i / steps)
    for (let j = 0; j < sides; j++) {
      const a = tau * j / sides
      pos.push(x + Math.max(.0001, width) * Math.cos(a), y + Math.max(.0001, depth) * Math.sin(a), z)
      if (!i) continue
      const k = i * sides + j, next = i * sides + (j + 1) % sides
      faces.push(k - sides, next - sides, k, next - sides, next, k)
    }
  }
  const geo = new BufferGeometry()
  geo.setAttribute('position', new Float32BufferAttribute(pos, 3))
  geo.setIndex(faces)
  geo.computeVertexNormals()
  return geo
}

export const pigments = {
  down: [.82, 0], wing: [.66, .01], bill: [.257, .052], silk: [.47, .03], lacquer: [.27, .32], alloy: [.29, .72],
  rubber: [.74, .05], glass: [.12, .17],
} as const
type Finish = keyof typeof pigments

// Each rigid part shares a draw call per finish, including the individually sculpted feathers.
export class Sculpt {
  private bins = new Map<Finish, BufferGeometry[]>()

  add(geo: BufferGeometry, paint: Paint, finish: Finish = 'down') {
    const p = geo.getAttribute('position'), colors = new Float32Array(p.count * 3)
    const solid = typeof paint === 'function' ? null : new Color(paint)
    for (let i = 0; i < p.count; i++) {
      const tint = solid ?? (paint as Exclude<Paint, string | number>)(p.getX(i), p.getY(i), p.getZ(i))
      tint.toArray(colors, i * 3)
    }
    geo.setAttribute('color', new Float32BufferAttribute(colors, 3))
    geo.deleteAttribute('uv')
    if (!this.bins.has(finish)) this.bins.set(finish, [])
    this.bins.get(finish)!.push(geo)
  }

  mount(parent: Group, shadows = true) {
    const batches = shadows || this.bins.size === 1 ? this.bins : new Map<Finish, BufferGeometry[]>([['silk', [...this.bins.values()].flat()]])
    for (const [finish, parts] of batches) {
      const [roughness, metalness] = pigments[finish]
      const mat = new MeshStandardMaterial({ roughness, metalness, vertexColors: true })
      if (shadows && (finish === 'wing' || finish === 'bill')) applyFinish(mat, finish)
      const mesh = new Mesh(mergeGeometries(parts), mat)
      mesh.castShadow = shadows
      mesh.receiveShadow = shadows
      mesh.name = finish
      parent.add(mesh)
      for (const geometry of parts) geometry.dispose()
    }
    this.bins.clear()
  }
}

export function joint(parent: Group, p: P = [0, 0, 0]) {
  const group = new Group()
  group.position.set(...p)
  parent.add(group)
  return group
}

export function release(root: Group) {
  root.removeFromParent()
  root.traverse(node => {
    if (node instanceof Mesh) {
      node.geometry.dispose()
      node.material.dispose()
    }
  })
}
