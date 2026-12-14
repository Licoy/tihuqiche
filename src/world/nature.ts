import * as T from 'three'
import { type Context } from './shared.ts'
import { randomSource, lightPoint } from './land.ts'
import { Instances } from './models.ts'
import { canopy, foliage, trunk, type Species } from './leaves.ts'

function trees(ctx: Context, species: Species) {
  const { land, map, seed } = ctx
  const rng = randomSource(seed + (species === 'palm' ? 3016 : 721))
  const stems = new Instances(trunk(species), new T.MeshLambertMaterial({ map: ctx.textures.trunk }))
  const crown = new Instances(canopy(species), foliage(ctx, species))
  const plant = (x: number, z: number, scale: number) => {
    const { height, surface, blocked } = land.sample(x, z)
    if (blocked || surface === 'ice' || height < 1 || land.distance(x, z) < 5.2) return
    if (map === 1 && height > 52) return
    const yaw = rng() * 6.28, size: [number, number, number] = [scale, scale, scale]
    const tint = map === 7 || map === 1 && height > 36 ? 0xb9e8ff : rng() < .47 ? 0xf3db99 : 0xc3e6ba
    stems.add([x, height, z], { size, yaw, tint: 0xb79c82 })
    crown.add([x, height, z], { size, yaw, tint })
    land.block({ x, z }, scale * .24)
  }
  if ([0, 2, 5, 6].includes(map) && (species !== 'pine' || map !== 0)) {
    for (const [x, z, s] of [[-5.8, -8, .97], [-6.5, 11, 1.21], [6.8, -9, 1.08],
      [8.6, -13.6, .76], [-6, -35, .85], [-6.3, -27, 1.13], [14, -43, 1.31]]) plant(x, z, s)
  }
  if (map === 2 || map === 5 || map === 6) {
    const path = land.paths[map === 2 ? 2 : map === 5 ? 0 : 10]
    const step = map === 2 ? 1 : 3
    for (let i = 1; i < path.length; i += step) {
      const p = path[i], q = path[i - 1]
      const a = Math.atan2(q.x - p.x, q.z - p.z)
      for (const sign of [-1, 1]) {
        const d = sign * (6.2 + rng() * (map === 2 ? 12 : 4))
        plant(p.x + Math.cos(a) * d, p.z - Math.sin(a) * d, .86 + rng() * .75)
      }
    }
  }
  const amount = species === 'palm' ? 420 : map === 2 ? 2610 : 895
  for (let i = 0; i < amount; i++) {
    const x = map === 0 && species === 'palm' ? rng() * 94 - 11 : rng() * 678 - 8
    const z = rng() * 936 - 468
    if (x < 21 && Math.abs(z) < 45 || map === 0 && species === 'pine' && x < 42) continue
    const cluster = Math.sin(x * .082) + Math.cos(z * .094)
    if (cluster > 1.27 || species === 'palm' && i > 212 && map === 0) continue
    plant(x, z, .61 + rng() * 1.03)
  }
  stems.chunks(ctx, 420, trunk(species, true))
  crown.chunks(ctx, 420, canopy(species, true))
}

function grass(ctx: Context) {
  const { land, map } = ctx
  const sprig = canopy('meadow'), material = foliage(ctx, 'meadow')
  const rows = new Map<number, Instances>()
  const rng = randomSource(ctx.seed + 27)
  const place = (x: number, z: number) => {
    const height = land.height(x, z)
    if (height < 1.3 || land.distance(x, z) < 4.52 || map === 1 && height > 36) return
    const key = Math.floor((x + 80) / 154) + Math.floor((z + 492) / 154) * 10
    if (!rows.has(key)) rows.set(key, new Instances(sprig, material))
    const s = .25 + rng() * .91
    rows.get(key)!.add([x, height - .04, z], {
      size: [s, s, s], yaw: rng() * 4, tint: map === 4 ? 0xffc270 : rng() < .3 ? 0xffdf8f : 0xdef0b2,
    })
  }
  for (const path of land.paths) {
    for (let i = 1; i < path.length; i++) {
      const { x, z } = path[i], prev = path[i - 1]
      const a = Math.atan2(x - prev.x, z - prev.z)
      const n = Math.hypot(x, z) < 124 ? 14 : 4
      for (let k = 0; k < n; k++) {
        const d = (rng() < .5 ? 1 : -1) * (4.72 + rng() * 2.85)
        place(x + Math.cos(a) * d + rng() * 1.6, z - Math.sin(a) * d + rng() * 1.6)
      }
    }
  }
  const range = [65, 107, 160, 212][ctx.quality]
  const tiles = [...rows.values()].map(row => {
    const mesh = row.attach(ctx, false)
    mesh.computeBoundingSphere()
    return mesh
  })
  ctx.animate.push((_time, camera) => {
    for (const tile of tiles) tile.visible = tile.boundingSphere!.distanceToPoint(camera.position) < range
  })
}

function boulder() {
  const geo = new T.IcosahedronGeometry(1, 2)
  const pos = geo.getAttribute('position'), uv = geo.getAttribute('uv')
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i)
    const warp = 1 + .21 * Math.sin(x * 6.7 + z * 1.3) * Math.cos(y * 5 + x * 2.2)
    pos.setXYZ(i, x * warp + y * .21, y * warp, z * warp)
    uv.setXY(i, x * .87 + z * .5, y * .9 + z * .55)
  }
  geo.computeVertexNormals()
  return geo
}

function stones(ctx: Context) {
  const { textures, land, map } = ctx
  const group = new Instances(boulder(), new T.MeshStandardMaterial({
    map: textures.rock, normalMap: textures.rockN, roughness: .88,
  }))
  const random = randomSource(ctx.seed - 713)
  const place = (x: number, z: number, s: number) => {
    const dist = land.distance(x, z), h = land.height(x, z)
    if (x > -45 && x < -5 && z > 0 && z < 40 && s > 1) return
    if (dist < 4.9 + s * 1.46 || h < -2.9 || h > 4 && x < -55) return
    const wet = h < .18
    const tint = map === 4 ? 0xe88359 : map === 7 ? 0xaccbec : wet ? 0x667480 : 0xc1bcbc
    group.add([x, h - s * .14, z], { size: [s, s * (.64 + random() * .82), s * .8], yaw: random() * 6.28, tint })
    if (s > .51) land.block({ x, z }, s * .84)
  }
  for (let i = 0; i < 1140; i++) {
    const coastal = i < 475
    const x = random() * (coastal ? 25 : 710) - (coastal ? 31 : 48)
    place(x, random() * 972 - 486, coastal ? random() * 3.25 + .24 : random() ** 2 * 6 + .22)
  }
  for (let i = 0; i < 53; i++) {
    const d = 13 + random() * 5
    place(lightPoint.x + d * Math.cos(i * 2.4), lightPoint.z + d * Math.sin(i * 2.4), random() * 3 + .82)
  }
  for (let i = 0; i < 187; i++) place((i % 2 ? 1 : -1) * (5.16 + random() * 4), random() * 54 - 39, .03 + random() ** 4 * .76)
  group.chunks(ctx, 225)
}

export function nature(ctx: Context) {
  if ([0, 6].includes(ctx.map)) trees(ctx, 'palm')
  if ([0, 1, 2, 7].includes(ctx.map)) trees(ctx, 'pine')
  if (ctx.map === 5) trees(ctx, 'sakura')
  if (ctx.map !== 3 && ctx.map !== 7) grass(ctx)
  if (ctx.map !== 3) stones(ctx)
}
