import * as T from 'three'
import { Architecture, Instances, paint } from './models.ts'
import type { Context } from './shared.ts'
import { randomSource } from './land.ts'

function facade(ctx: Context, city: boolean) {
  const { pen, texture } = paint(ctx, 512, 512)
  const random = randomSource(183)
  const n = city ? 12 : 4, side = 512 / n
  pen.fillStyle = city ? '#283543' : '#fdfbf4'
  pen.fillRect(0, 0, 512, 512)
  for (let i = 0; i < n * 2; i++) {
    for (let j = 0; j < n; j++) {
      const x = j * side, y = i * 512 / (n * 2), shade = random()
      if (city) {
        pen.fillStyle = shade > .63 ? '#f5e0bb' : shade > .41 ? '#4d758c' : '#335067'
        pen.fillRect(x + 2, y + 1, side - 4, side * .36)
        pen.fillStyle = '#091929'
        pen.fillRect(x, y + side * .38, side, side * .064)
      } else {
        pen.fillStyle = '#8b7662'
        pen.fillRect(x, y, side, 1)
      }
    }
  }
  if (!city) {
    for (let i = 0; i < 26000; i++) {
      pen.fillStyle = 'rgba(57,36,23,' + random() * .24 + ')'
      pen.fillRect(random() * 512, random() * 512, 2, 2)
    }
  }
  return texture
}

function tiledRoof() {
  const shape = new T.Shape()
  shape.moveTo(-1, 0)
  shape.lineTo(0, 1)
  shape.lineTo(1, 0)
  shape.closePath()
  return new T.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false }).translate(0, 0, -.5)
}

function town(ctx: Context, kit: Architecture) {
  const { land, map } = ctx
  const alpine = map === 1 || map === 7, wood = map === 2 || alpine
  const roofs = new Instances(tiledRoof(), new T.MeshStandardMaterial({ roughness: .81 }))
  const walls = new Instances(new T.BoxGeometry(), new T.MeshStandardMaterial({ map: facade(ctx, false) }))
  const random = randomSource(24807)
  function house(x: number, z: number) {
    const { blocked, height: y } = land.sample(x, z)
    if (blocked || land.distance(x, z) < 13 || y < 2 || Math.abs(land.height(x + 4, z) - y) > 2.8) return
    const h = random() > .47 ? 5.85 : 3.13
    const tint = wood ? 0x996953 : [0xffedd5, 0xfff9e9, 0xf6c999, 0xf4cab7][Math.floor(random() * 4)]
    const tile = alpine ? 0xe9f3ff : map === 5 || wood ? 0x3e4c54 : 0xb85233
    walls.add([x, y + h / 2 - 1.95, z], { size: [8.14, h + 3.9, 7.7], tint })
    roofs.add([x, y + h, z], { size: [4.67, wood ? 3.27 : 1.84, 8.67], tint: tile })
    kit.box.add([x + 2.6, y + h + 1.3, z + 2], { size: [.66, 2.9, .82], tint: 0x915c47 })
    kit.box.add([x, y + 1.03, z + 3.89], { size: [1.32, 2.38, .2], tint: 0x285868 })
    kit.box.add([x, y + h - .02, z], { size: [8.83, .21, 8.46], tint: 0x5a4136 })
    for (let i = 0; i < (h > 5 ? 2 : 1); i++) {
      for (const dir of [-1, 1]) {
        const yy = y + i * 2.82 + 1.65, pane = random() > .5 ? 0x487687 : 0xffcf84
        kit.box.add([x + 2.4 * dir, yy, z], { size: [1.38, 1.45, 7.94], tint: 0x235565 })
        kit.box.add([x, yy, z + 2.17 * dir], { size: [8.28, 1.5, 1.42], tint: 0x174d60 })
        kit.beacon.add([x, yy, z + 2.17 * dir], { size: [8.36, 1.19, 1.17], tint: pane })
        kit.beacon.add([x + 2.4 * dir, yy, z], { size: [1.17, 1.13, 8.03], tint: pane })
      }
    }
    land.block({ x, z }, 4.12, { depth: 3.91 })
  }
  for (const [cx, cz] of [[45, -77], [77, 95], [269, 221], [437, -79], [322, -271], [165, 311]]) {
    for (let i = 0; i < (wood ? 4 : 15); i++) house(cx + i % 4 * 13, cz + Math.floor(i / 4) * 13)
  }
  roofs.chunks(ctx, 395)
  walls.chunks(ctx, 395)
}

function highRise(ctx: Context, kit: Architecture) {
  const random = randomSource(1989)
  const skin = facade(ctx, true)
  const glass = new T.MeshStandardMaterial({
    map: skin, emissive: 0xe4f6ff, emissiveMap: skin, metalness: .36, roughness: .25,
  })
  const buildings = new Instances(new T.BoxGeometry(), glass)
  const tower = (x: number, z: number) => {
    const w = 12 + random() * 9, d = 13 + random() * 8, h = 16 + random() ** 2 * 97
    if (Math.abs(z - 23) < 14) return
    const y = x < -85 ? -1 : ctx.land.height(x, z)
    if (x > -85 && (ctx.land.distance(x, z) < .5 * Math.hypot(w, d) + 5 || y < 0)) return
    const neon = [0x00dfff, 0xf85ca8, 0xe0b05a, 0x7d80ff][Math.floor(random() * 4)]
    const base = y + h
    buildings.add([x, y + h / 2 - 2, z], { size: [w, h + 4, d], tint: [0xbdd7e8, 0x6ba0bc, 0xaf9e9a][Math.floor(random() * 3)] })
    kit.beacon.add([x, base, z], { size: [w + .52, .69, d + .54], tint: neon })
    kit.beacon.add([x - w / 2, y + h / 2, z + d / 2], { size: [.41, h, .41], tint: neon })
    kit.box.add([x, base + 1.3, z], { size: [w * .72, 2.71, d * .72], tint: 0x364956 })
    if (h > 60) kit.pipe.add([x + 2, base + 6.78, z], { size: [.17, 14, .17], tint: 0x44627a })
    ctx.land.block({ x, z }, w / 2, { depth: d / 2 })
  }
  for (let x = 25; x < 684; x += 32) {
    for (let z = -439; z < 475; z += 31) {
      if (random() > .33 || x < 93) tower(x, z)
    }
  }
  for (let z = -577; z < 577; z += 27) tower(-163 - 85 * random(), z)
  buildings.attach(ctx)
  ctx.animate.push(time => { glass.emissiveIntensity = .067 + (1 - ctx.daylight) * (.93 + .04 * Math.sin(time)) })
}

export function towns(ctx: Context, kit: Architecture) {
  if (ctx.map === 3) highRise(ctx, kit)
  else if (ctx.map !== 4 && ctx.map !== 6) town(ctx, kit)
}
