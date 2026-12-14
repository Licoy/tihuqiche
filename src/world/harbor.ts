import * as T from 'three'
import { lightPoint } from './land.ts'
import type { Context } from './shared.ts'
import { Architecture } from './models.ts'

const white = 0xfff6df, red = 0xe73926, dark = 0x243b44

function tower(ctx: Context, kit: Architecture) {
  const { x, z } = lightPoint
  const y = ctx.land.height(x, z) - .36
  const cylinder = (base: number, [radius, height]: [number, number], tint: number) =>
    kit.drum.add([x, y + base + height / 2, z], { size: [radius, height, radius], tint })
  cylinder(-1, [4.65, 1.65], 0x938577)
  cylinder(.54, [3.84, 1.1], white)
  for (let i = 0; i < 3; i++) {
    const r = 3.38 * .76 ** i
    kit.cone.add([x, y + 4.16 + i * 5.2, z], { size: [r, 5.26, r], tint: i === 1 ? red : white })
    const a = i * .65 - .15
    kit.box.add([x + r * .88 * Math.cos(a), y + 4.16 + i * 5.2, z - r * .88 * Math.sin(a)],
      { size: [.21, 1.25, .6], yaw: a, tint: dark })
  }
  cylinder(16.74, [1.99, .56], red)
  cylinder(17.25, [2.45, .32], dark)
  cylinder(17.55, [1.34, .58], red)
  cylinder(18.06, [1.19, 2.06], 0xfcba57)
  cylinder(20, [1.63, .28], dark)
  kit.roof.add([x, y + 21, z], { size: [1.73, 1.56, 1.73], tint: red })
  kit.pipe.add([x, y + 22.09, z], { size: [.078, 2.3, .078], tint: dark })
  kit.box.add([x + 3.14, y + 1.85, z], { size: [.64, 2.72, 1.31], tint: 0x216174 })
  for (let i = 0; i < 16; i++) {
    const a = Math.PI * i / 8, dx = Math.sin(a), dz = Math.cos(a)
    kit.pipe.add([x + dx * 2.26, y + 18.09, z + dz * 2.26], { size: [.038, 1.12, .038], tint: dark })
    kit.metal.add([x + dx * 2.23, y + 18.65, z + dz * 2.23], { size: [.95, .09, .09], yaw: a, tint: dark })
    if (i % 2 === 0) kit.pipe.add([x + dx * 1.18, y + 19.1, z + dz * 1.18],
      { size: [.064, 2.11, .064], tint: dark })
  }
  const lamp = new T.Mesh(new T.SphereGeometry(1.05), new T.MeshBasicMaterial({ color: new T.Color(8, 4, 1.4) }))
  lamp.position.set(x, y + 19.16, z)
  ctx.group.add(lamp)
  ctx.animate.push(time => {
    lamp.position.set(x + .52 * Math.cos(time * .82), y + 19.16, z + .52 * Math.sin(time * .82))
  })
  ctx.land.block({ x, z }, 3.6)
}

function yacht(tint: number) {
  const boat = new T.Group()
  const sail = new T.PlaneGeometry(1, 1, 7, 12)
  const pos = sail.getAttribute('position')
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i) + .5, t = pos.getY(i) + .5
    pos.setXYZ(i, u * 3.2 * (1 - t), 1.46 + t * 7.5 + .12 * u, .75 * (1 - t) * Math.sin(Math.PI * u))
  }
  sail.computeVertexNormals()
  const canvas = new T.MeshLambertMaterial({ color: white, side: T.DoubleSide })
  const jib = new T.Mesh(sail, new T.MeshLambertMaterial({ color: tint, side: T.DoubleSide }))
  jib.scale.set(-.84, .83, 1)
  const mast = new T.Mesh(new T.CylinderGeometry(.035, .066, 9.2, 8), canvas)
  mast.position.y = 4.56
  const cabin = new T.Mesh(new T.BoxGeometry(2.74, .6, 1.21), canvas)
  cabin.position.set(.66, .59, 0)
  const hull = new T.Mesh(new T.SphereGeometry(1, 24, 10), new T.MeshLambertMaterial({ color: 0x284058 }))
  hull.scale.set(4.5, .76, 1.12)
  boat.add(hull, cabin, mast, new T.Mesh(sail, canvas), jib)
  return boat
}

function marina(ctx: Context, kit: Architecture) {
  for (let i = 0; i < 9; i++) {
    const z = i * 8 + 39, x = -26
    kit.box.add([x, .86, z], { size: [3.2, .5, 8.04], tint: 0xad774d })
    for (const side of [-1, 1]) {
      kit.pipe.add([x + 1.47 * side, -.87, z + 3], { size: [.16, 5.8, .16], tint: 0x4a3931 })
    }
    ctx.land.block({ x, z }, 1.58, { depth: 4.02 })
  }
  for (const z of [38, 68, 96]) {
    kit.box.add([-32, .85, z], { size: [13, .47, 2.1], tint: 0xad774d })
    ctx.land.block({ x: -32, z }, 6.5, { depth: 1.05 })
  }
}

export function harbor(ctx: Context, kit: Architecture) {
  if (![0, 3, 5, 6].includes(ctx.map)) return
  if (ctx.map === 0) tower(ctx, kit)
  marina(ctx, kit)
  const moorings = [[-48, 12], [-127, -54], [-38, -57], [-55, -129], [-116, 95], [-32, 63], [-32, 89]]
  moorings.forEach(([x, z], i) => {
    const boat = yacht([0xf04e28, 0x207ea1, 0xf2bc56][i % 3])
    boat.rotation.y = -1.13 + .33 * Math.sin(i)
    boat.scale.setScalar(i === 0 ? .9 : 1 + .26 * Math.sin(i))
    ctx.group.add(boat)
    ctx.animate.push(time => {
      boat.position.set(x, .12 + .14 * Math.cos(time * 1.54 + i), z + (i < 5 ? Math.sin(time * .043 + i) * 9 : 0))
      boat.rotation.z = Math.sin(time * 1.75 + i) * .046
      boat.rotation.x = Math.cos(time * .94 + i) * .069
    })
  })
}
