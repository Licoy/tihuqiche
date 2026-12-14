import * as T from 'three'
import { Architecture, paint, Instances } from './models.ts'
import type { Context } from './shared.ts'

function signs(ctx: Context, kit: Architecture) {
  const { pen, texture } = paint(ctx, 1024, 256)
  const gradient = pen.createLinearGradient(0, 0, 1024, 0)
  gradient.addColorStop(0, '#5521a9')
  gradient.addColorStop(1, '#ef1572')
  pen.fillStyle = gradient
  pen.fillRect(0, 0, 1024, 256)
  pen.fillStyle = '#fff9d4'
  pen.font = 'italic 900 142px Arial'
  pen.fillText('VELO CITY', 45, 181)
  pen.beginPath()
  pen.moveTo(837, 42)
  pen.lineTo(997, 128)
  pen.lineTo(837, 214)
  pen.lineTo(889, 128)
  pen.fill()
  const signs = new Instances(new T.PlaneGeometry(7.6, 1.9).translate(0, 0, .21),
    new T.MeshBasicMaterial({ map: texture, toneMapped: false }))
  for (const path of ctx.land.paths.slice(0, 8)) {
    for (let i = 13; i < path.length; i += 28) {
      const p = path[i], q = path[i - 1]
      const yaw = Math.atan2(p.x - q.x, p.z - q.z)
      const side = i % 8 > 3 ? 1 : -1
      const x = p.x + side * Math.cos(yaw) * 7.3, z = p.z - side * Math.sin(yaw) * 7.3
      if (ctx.land.distance(x, z) < 6.6) continue
      const y = ctx.land.height(x, z)
      kit.metal.add([x, y + 2.8, z], { size: [.24, 6.9, .24], tint: 0x2a3050 })
      kit.beacon.add([x + .16, y + 2.8, z], { size: [.06, 6.9, .06], tint: side > 0 ? 0x03f1ff : 0xf32eab })
      const facing = yaw - side * 1.36
      signs.add([x, y + 6.5, z], { yaw: facing })
      signs.add([x, y + 6.5, z], { yaw: facing + Math.PI })
      ctx.land.block({ x, z }, .15)
    }
  }
  signs.attach(ctx)
}

export function metro(ctx: Context, kit: Architecture) {
  signs(ctx, kit)
  const h = 21.8, z = 23
  kit.metal.add([273, h, z], { size: [578, 1.34, 4.93], tint: 0x3f4b65 })
  kit.beacon.add([273, h + .42, z + 2.49], { size: [578, .24, .12], tint: 0xff228a })
  for (let x = 4; x < 559; x += 21) {
    if (ctx.land.distance(x, z) < 6) continue
    const base = ctx.land.height(x, z)
    kit.pipe.add([x, (h + base) / 2, z], { size: [.82, h - base + .88, .82], tint: 0x435676 })
    kit.box.add([x, h - 1.04, z], { size: [2.83, .91, 4.41], tint: 0x4f5972 })
    ctx.land.block({ x, z }, .82)
  }
  const train = new T.Group()
  const ivory = new T.MeshStandardMaterial({ color: 0xe9eff5, roughness: .36, metalness: .14 })
  const window = new T.MeshBasicMaterial({ color: 0x50e8ff })
  const shape = new T.BoxGeometry(12, 2.78, 3.32)
  const strip = new T.BoxGeometry(10.96, 1.21, 3.4)
  for (let i = 0; i < 4; i++) {
    const body = new T.Mesh(shape, ivory), pane = new T.Mesh(strip, window)
    body.position.x = pane.position.x = -12.4 * i
    train.add(body, pane)
  }
  ctx.group.add(train)
  ctx.animate.push(time => { train.position.set(274 + 242 * Math.sin(time * .117), h + 2.14, z) })
}
