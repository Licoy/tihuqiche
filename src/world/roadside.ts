import * as T from 'three'
import { Architecture, paint, Instances, type Tuple } from './models.ts'
import type { Context } from './shared.ts'
import type { Land, Point } from './land.ts'

function caution(ctx: Context) {
  const { pen, texture } = paint(ctx, 384, 384)
  pen.fillStyle = '#283335'
  pen.beginPath()
  pen.roundRect(2, 2, 380, 380, 23)
  pen.fill()
  pen.fillStyle = '#ffbd27'
  pen.beginPath()
  pen.roundRect(15, 15, 354, 354, 14)
  pen.fill()
  pen.translate(192, 192)
  pen.rotate(Math.PI / 4)
  pen.lineWidth = 34
  pen.strokeStyle = '#1f2422'
  pen.beginPath()
  pen.moveTo(-44, 153)
  pen.bezierCurveTo(-43, -39, 68, 87, 67, -84)
  pen.stroke()
  pen.fillStyle = '#1f2422'
  pen.beginPath()
  pen.moveTo(67, -158)
  pen.lineTo(1, -64)
  pen.lineTo(132, -64)
  pen.fill()
  const shape = new T.PlaneGeometry(1.05, 1.05).rotateZ(Math.PI / 4)
  return new Instances(shape, new T.MeshStandardMaterial({ map: texture, alphaTest: .39, side: T.DoubleSide }))
}

function shoulder(land: Land, path: Point[], i: number) {
  const p = path[i], q = path[i - 1]
  const yaw = Math.atan2(q.x - p.x, q.z - p.z)
  const x = p.x + Math.cos(yaw) * 4.93, z = p.z - Math.sin(yaw) * 4.93
  return { x, y: land.height(x, z), z, yaw, valid: land.distance(x, z) > 4.72 }
}

function barriers(ctx: Context, kit: Architecture, path: Point[]) {
  const { land } = ctx
  let previous: Tuple | undefined
  for (let i = 1; i < path.length; i++) {
    const { x, y, z, valid } = shoulder(land, path, i)
    const gap = Math.abs(z) < 14 || i % 23 < 5
    if (!valid || gap || i < 4 || i > path.length - 4) {
      previous = undefined
      continue
    }
    const top: Tuple = [x, y + .69, z]
    kit.metal.add([x, y + .34, z], { size: [.096, .82, .11], tint: 0x7d8487 })
    kit.box.add([x, y + .79, z], { size: [.175, .124, .145], tint: i % 4 === 1 ? 0xf4862a : 0xe7e6df })
    land.block({ x, z }, .09)
    if (previous) {
      const dx = x - previous[0], dz = z - previous[2], yaw = Math.atan2(dx, dz)
      const length = Math.hypot(dx, dz)
      kit.beam(previous, top, { radius: .119, square: true, tint: 0xbdc7cf })
      kit.beam([previous[0], previous[1] - .15, previous[2]], [x, top[1] - .15, z],
        { radius: .086, square: true, tint: 0x98a6ad })
      land.block({ x: x - dx * .5, z: z - dz * .5 }, .1, { depth: .5 * length, yaw })
    }
    previous = top
  }
}

export function roadside(ctx: Context, kit: Architecture) {
  const { land, map } = ctx
  const signs = caution(ctx)
  for (const n of [0, 4, 8]) barriers(ctx, kit, land.paths[n])
  for (const path of land.paths) {
    for (let i = 11; i < path.length - 9; i += 29) {
      const { x, y, z, yaw, valid } = shoulder(land, path, i)
      if (!valid || Math.abs(z) < 26 && x < 12) continue
      kit.metal.add([x, y + .67, z], { size: [.099, 1.49, .099], tint: 0x858579 })
      signs.add([x, y + 1.99, z], { yaw })
      land.block({ x, z }, .08)
    }
  }
  const position: Tuple = [5.65, land.height(5.65, -20.5), -20.5]
  kit.metal.add([position[0], position[1] + .69, position[2]], { size: [.093, 1.78, .092], tint: 0x8c979b })
  signs.add([position[0], position[1] + 1.97, position[2]], { yaw: -.38 })
  land.block({ x: position[0], z: position[2] }, .08)
  signs.attach(ctx)
  if (map === 3 || map === 5 || map === 0) streetlights(ctx, kit)
}

function streetlights(ctx: Context, kit: Architecture) {
  const { land, map } = ctx
  for (const path of land.paths) {
    for (let i = 8; i < path.length; i += map === 3 ? 9 : 23) {
      const { x, y, z, valid, yaw } = shoulder(land, path, i)
      if (!valid || Math.hypot(x, z) < 40) continue
      const dx = Math.cos(yaw) * 1.27, dz = -Math.sin(yaw) * 1.27
      kit.pipe.add([x, y + 2.64, z], { size: [.078, 5.41, .078], tint: 0x404c57 })
      kit.beam([x, y + 5.31, z], [x + dx, y + 5.78, z + dz])
      kit.metal.add([x + dx, y + 5.72, z + dz], { size: [.98, .16, .37], yaw, tint: 0x425368 })
      kit.beacon.add([x + dx, y + 5.61, z + dz], { size: [.81, .091, .29], yaw, tint: 0xffda8d })
      land.block({ x, z }, .09)
    }
  }
}
