import * as T from 'three'
import { Architecture, Instances } from './models.ts'
import type { Context } from './shared.ts'
import { randomSource } from './land.ts'

function pillar() {
  const shape = new T.CylinderGeometry(.81, 1, 1, 21, 21)
  const pos = shape.getAttribute('position'), uv = shape.getAttribute('uv')
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), y = pos.getY(i)
    const a = Math.atan2(z, x)
    const band = .077 * Math.sin(y * 53) + .08 * Math.cos(y * 8 + Math.sin(a * 2))
    const r = 1 + .21 * Math.sin(a * 7) + band
    pos.setXYZ(i, x * r, y + .071 * Math.sin(x * 4.7 + z), z * r)
    uv.setXY(i, uv.getX(i) * 3, 5 * y)
  }
  shape.computeVertexNormals()
  return shape
}

function arch(ctx: Context, material: T.Material, z: number) {
  const point = ctx.land.paths[0].reduce((a, b) => Math.abs(b.z - z) < Math.abs(a.z - z) ? b : a)
  const x = point.x, y = ctx.land.height(x, point.z)
  const controls = [[-18, -8], [-15, 11], [-8, 15], [6, 14], [13, 9], [18, -5]]
  const path = new T.CatmullRomCurve3(controls.map(([dx, dy]) => new T.Vector3(x + dx, y + dy, point.z)))
  const shape = new T.TubeGeometry(path, 42, 3.86, 20)
  const pos = shape.getAttribute('position'), uv = shape.getAttribute('uv')
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i), h = pos.getY(i), v = pos.getZ(i)
    const noise = Math.cos(u * .81 + h * 2.4 + v * 1.7)
    pos.setXYZ(i, u + .69 * Math.cos(h * .83 + z) + noise * .26, h + noise * .61, v + noise * .51)
    uv.setXY(i, .082 * (u + v), h * .168)
  }
  shape.computeVertexNormals()
  const mesh = new T.Mesh(shape, material)
  mesh.castShadow = true
  mesh.receiveShadow = true
  ctx.group.add(mesh)
  for (const dir of [-1, 1]) ctx.land.block({ x: x + dir * 16, z: point.z }, 4.31)
}

function cactus(ctx: Context, kit: Architecture) {
  const rand = randomSource(ctx.seed - 8812)
  const tint = 0x5c7c40
  for (let i = 0; i < 215; i++) {
    const p = ctx.land.paths[0][i], x = p.x + (i % 2 ? 1 : -1) * (7.4 + rand() * 25)
    const y = ctx.land.height(x, p.z), r = .083 + rand() * .113
    if (ctx.land.distance(x, p.z) < 6) continue
    const h = r * 18
    kit.pipe.add([x, y + h * .46, p.z], { size: [r, h, r], tint })
    const dx = (rand() > .5 ? 1 : -1) * r * 3.54
    kit.beam([x, y + h * .38, p.z], [x + dx, y + h * .49, p.z], { tint, radius: r * .78 })
    kit.pipe.add([x + dx, y + h * .64, p.z], { size: [r * .78, h * .36, r * .78], tint })
    ctx.land.block({ x, z: p.z }, .21)
  }
}

export function canyon(ctx: Context, kit: Architecture) {
  const material = new T.MeshStandardMaterial({
    map: ctx.textures.rock, normalMap: ctx.textures.rockN, roughness: .88, color: 0xff9576,
  })
  const mesas = new Instances(pillar(), material)
  for (let i = 0; i < 130; i++) {
    const x = i < 63 ? ctx.random() * 68 - 115 : ctx.random() * 653
    const z = ctx.random() * 995 - 490
    const h = ctx.random() * 52 + 16, size = 5 + ctx.random() * 11
    if (ctx.land.distance(x, z) < size + 8) continue
    mesas.add([x, ctx.land.height(x, z) + h * .34, z], { size: [size, h, size], yaw: i })
    ctx.land.block({ x, z }, size)
  }
  mesas.chunks(ctx, 420)
  arch(ctx, material, -41)
  arch(ctx, material, 84)
  cactus(ctx, kit)
}
