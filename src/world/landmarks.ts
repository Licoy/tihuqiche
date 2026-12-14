import * as T from 'three'
import { Architecture, type Tuple } from './models.ts'
import { lightPoint } from './land.ts'
import type { Context } from './shared.ts'

const vermilion = 0xc53526, ink = 0x273b42, cream = 0xfff0cc, bronze = 0xb1884f

function cableway(ctx: Context, kit: Architecture) {
  const anchors: Tuple[] = [[444, 143, -161], [568, 123, -246], [644, 118, -213], [684, 150, -355]]
  const path = new T.CatmullRomCurve3(anchors.map(p => new T.Vector3(...p)))
  const wire = new T.Mesh(new T.TubeGeometry(path, 64, .069, 5), new T.MeshLambertMaterial({ color: ink }))
  ctx.group.add(wire)
  for (const [x, y, z] of anchors) {
    const base = ctx.land.height(x, z)
    kit.beam([x, base - .65, z], [x, y, z], { radius: .57, tint: 0x526372 })
    kit.metal.add([x, y, z], { size: [5, .76, 1.12], yaw: -.78, tint: ink })
    if (ctx.land.distance(x, z) > 5.2) ctx.land.block({ x, z }, .57)
  }
  for (let i = 0; i < 6; i++) {
    const car = new T.Group()
    const shell = new T.Mesh(new T.BoxGeometry(3.1, 3.2, 3.6), new T.MeshStandardMaterial({ color: vermilion }))
    const glass = new T.Mesh(new T.BoxGeometry(3.2, 1.69, 3.72),
      new T.MeshStandardMaterial({ color: 0x31516a, metalness: .36, roughness: .16 }))
    const arm = new T.Mesh(new T.CylinderGeometry(.062, .11, 1.74), new T.MeshStandardMaterial({ color: ink }))
    shell.position.y = -2.94
    glass.position.y = -2.72
    arm.position.y = -.72
    car.rotation.y = -.78
    car.add(shell, glass, arm)
    ctx.group.add(car)
    ctx.animate.push(time => {
      const t = (time * .008 + i / 6) % 1
      path.getPointAt(t, car.position)
      car.rotation.z = Math.cos(time + i) * .023
    })
  }
}

function lookout(ctx: Context, kit: Architecture, [x, z]: [number, number]) {
  const y = ctx.land.height(x, z)
  for (const side of [-1, 1]) {
    for (const sign of [-1, 1]) {
      const a = x + side * 2.67, b = z + sign * 2.67
      kit.beam([a, y - 2, b], [a, y + 17, b], { radius: .35, tint: 0x66371e, square: true })
      for (let i = 0; i < 3; i++) {
        const h = y + i * 5.15
        kit.beam([a, h, b], [a - side * 5.35, h + 5.15, b], { radius: .16, tint: 0x93492b })
        kit.beam([a, h, b], [a, h + 5.15, b - sign * 5.35], { radius: .16, tint: 0x93492b })
      }
    }
  }
  kit.box.add([x, y + 15.8, z], { size: [8.52, .48, 8.52], tint: 0x704126 })
  kit.box.add([x, y + 17.76, z], { size: [5.82, 3.73, 5.82], tint: 0xa65534 })
  kit.beacon.add([x, y + 18.17, z], { size: [5.91, 1.56, 5.91], tint: 0xf6be78 })
  kit.roof.add([x, y + 20.86, z], { size: [5.97, 3.31, 5.97], tint: 0x52685b })
  kit.pipe.add([x, y + 22.93, z], { size: [.1, 6.21, .1], tint: ink })
  ctx.land.block({ x, z }, 2.79)
}

function pagoda(ctx: Context, kit: Architecture, [x, z]: [number, number]) {
  const y = ctx.land.height(x, z)
  for (let i = 0; i < 5; i++) {
    const w = 12 - i * 1.35, h = y + 4.65 * i
    kit.box.add([x, h + 1.34, z], { size: [w, 4.82, w], tint: vermilion })
    kit.box.add([x, h + 2.1, z], { size: [w + .14, 1.79, w + .14], tint: cream })
    for (const s of [-1, 1]) {
      for (const sign of [-1, 1]) {
        kit.pipe.add([x + w * .51 * s, h + 1.76, z + w * .51 * sign], { size: [.23, 3.68, .23], tint: vermilion })
      }
    }
    kit.box.add([x, h + 3.51, z], { size: [w + 4, .51, w + 4], tint: ink })
    const roof = new T.Mesh(new T.CylinderGeometry(w * .47, w * .716 + 3.23, 2.56, 4),
      new T.MeshStandardMaterial({ color: 0x243f46 }))
    roof.position.set(x, h + 4.66, z)
    roof.rotation.y = Math.PI / 4
    ctx.group.add(roof)
  }
  kit.roof.add([x, y + 26.53, z], { size: [1.01, 6.3, 1.01], tint: bronze })
  ctx.land.block({ x, z }, 6.16)
}

function shrine(ctx: Context, kit: Architecture) {
  pagoda(ctx, kit, [-85, 72])
  pagoda(ctx, kit, [43, -51])
  for (const z of [-18, -24, -30]) {
    const y = ctx.land.height(0, z), cx = (z + 18) * -.177
    for (const x of [-5.64, 5.64]) {
      kit.drum.add([x + cx, y + 2.72, z], { size: [.28, 8.54, .28], tint: vermilion })
      kit.drum.add([x + cx, y + .33, z], { size: [.41, 1.58, .41], tint: ink })
      ctx.land.block({ x: x + cx, z }, .4)
    }
    kit.box.add([cx, y + 5.54, z], { size: [13.66, .32, .42], tint: vermilion })
    kit.box.add([cx, y + 6.97, z], { size: [14.55, .54, .65], tint: vermilion })
    kit.box.add([cx, y + 7.3, z], { size: [15.16, .28, .85], tint: ink })
    kit.box.add([cx, y + 6.15, z], { size: [1.03, 1.21, .44], tint: bronze })
  }
}

function observatory(ctx: Context, kit: Architecture, [x, z]: [number, number]) {
  const y = Math.max(0,ctx.land.height(x, z))
  kit.drum.add([x, y + 3.2, z], { size: [8.31, 11.6, 8.31], tint: 0xb6c4ce })
  kit.drum.add([x, y + 8.9, z], { size: [8.61, 1.39, 8.61], tint: 0x546479 })
  kit.round.add([x, y + 9.16, z], { size: [8, 8, 8], tint: 0xe9f3ff })
  kit.metal.add([x, y + 13.45, z], { size: [1.92, 7.66, 12.5], tint: 0x324a5c })
  kit.beam([x, y + 14, z], [x + 2.5, y + 18.4, z + 6.5], { radius: 1.16, tint: 0x2d3f55 })
  for (let i = 0; i < 16; i++) {
    const a = Math.PI * i / 8
    kit.beacon.add([x + 8.32 * Math.sin(a), y + 6.46, z + 8.32 * Math.cos(a)],
      { size: [1.51, 1.22, .18], yaw: a, tint: 0x97e9f4 })
  }
  ctx.land.block({ x, z }, 8.31)
}

function turbine(ctx: Context, kit: Architecture, [x, z]: [number, number]) {
  const y = ctx.land.height(x, z) + 32
  kit.cone.add([x, y - 16.7, z], { size: [1.18, 35, 1.18], tint: cream })
  const head = new T.Group()
  const paint = new T.MeshStandardMaterial({ color: 0xfff8eb })
  head.add(new T.Mesh(new T.SphereGeometry(1.47, 16, 8), paint))
  for (let i = 0; i < 3; i++) {
    const blade = new T.Mesh(new T.CylinderGeometry(.09, .69, 14.5, 6).translate(0, 7.5, 0), paint)
    blade.rotation.z = Math.PI * 2 * i / 3
    head.add(blade)
  }
  head.rotation.y = 2.19
  head.position.set(x + 1.22, y, z - .62)
  ctx.group.add(head)
  ctx.animate.push(time => { head.rotation.z = time * .53 + x })
  ctx.land.block({ x, z }, 1.2)
}

export function landmarks(ctx: Context, kit: Architecture) {
  if (ctx.map === 1) cableway(ctx, kit)
  if (ctx.map === 2) {
    lookout(ctx, kit, [-85, 72])
    lookout(ctx, kit, [223, -27])
  }
  if (ctx.map === 5) shrine(ctx, kit)
  if (ctx.map === 6) {
    turbine(ctx, kit, [lightPoint.x, lightPoint.z])
    turbine(ctx, kit, [37, -59])
    turbine(ctx, kit, [98, -99])
  }
  if (ctx.map === 7) {
    observatory(ctx, kit, [-85, 72])
    observatory(ctx, kit, [-101, -26])
  }
}
