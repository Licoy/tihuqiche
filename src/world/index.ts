import * as T from 'three'
import { Land, center, radius, randomSource, startFor } from './land.ts'
import { loadTextures, type Context, type World, type WorldOptions } from './shared.ts'
import { buildLand } from './ground.ts'
import { climate, illuminate } from './sky.ts'
import { Architecture } from './models.ts'
import { nature } from './nature.ts'
import { roadside } from './roadside.ts'
import { towns } from './towns.ts'
import { landmarks } from './landmarks.ts'
import { traffic } from './traffic.ts'
import { metro } from './city.ts'
import { canyon } from './canyon.ts'
import { harbor } from './harbor.ts'
import { buildSea } from './water.ts'

export type { World, WorldOptions } from './shared.ts'
export type { Point, Surface, Ground } from './land.ts'

function cleanup(ctx: Context) {
  const materials = new Set<T.Material>(), geometries = new Set<T.BufferGeometry>()
  ctx.group.removeFromParent()
  ctx.group.traverse(object => {
    if (object instanceof T.InstancedMesh) object.dispose()
    if (!(object instanceof T.Mesh || object instanceof T.Line || object instanceof T.Points)) return
    geometries.add(object.geometry)
    for (const m of [object.material].flat()) materials.add(m)
  })
  for (const geometry of geometries) geometry.dispose()
  for (const material of materials) material.dispose()
  for (const dispose of ctx.release) dispose()
  for (const texture of Object.values(ctx.textures)) texture.dispose()
  if (ctx.scene.environment === ctx.textures.environment) ctx.scene.environment = null
  if (ctx.scene.fog === ctx.fog) ctx.scene.fog = null
  if (ctx.scene.background === ctx.fog.color) ctx.scene.background = null
}

export async function createWorld(options: WorldOptions): Promise<World> {
  const { scene, seed, map, quality } = options
  if (!Number.isInteger(map) || map < 0 || map > 7) throw new RangeError('世界编号必须为 0 至 7')
  if (!Number.isInteger(quality) || quality < 0 || quality > 3) throw new RangeError('画质必须为 0 至 3')
  if (!Number.isFinite(options.hour) || options.hour < 0 || options.hour >= 24) throw new RangeError('时间必须介于 0 与 24 时之间')
  if (!Number.isSafeInteger(seed)) throw new RangeError('地图种子必须是有效整数')
  if (!['clear', 'rain', 'snow', 'fog', 'cloudy'].includes(options.weather)) throw new RangeError('天气类型无效')
  const loading = loadTextures(options)
  const land = new Land(map, seed)
  const ctx: Context = {
    ...options, ...climate(options), land, textures: await loading,
    random: randomSource(seed), group: new T.Group(), animate: [], release: [],
  }
  illuminate(ctx)
  buildLand(ctx)
  if (map !== 4) buildSea(ctx)
  const kit = new Architecture()
  harbor(ctx, kit)
  roadside(ctx, kit)
  if (map === 3) metro(ctx, kit)
  if (map === 4) canyon(ctx, kit)
  landmarks(ctx, kit)
  towns(ctx, kit)
  nature(ctx)
  kit.attach(ctx)
  traffic(ctx)
  scene.add(ctx.group)
  let seconds = 0, ridingTime = 0
  return {
    get hour() { return ctx.hour },
    spawn: startFor(land), center, radius, paths: land.paths,
    sample: (x, z) => land.sample(x, z),
    update(dt, camera, focus, riding = false) {
      ridingTime = riding ? ridingTime + dt : 0
      ctx.hour = (options.hour + ridingTime / 40) % 24
      seconds += dt
      for (const tick of ctx.animate) tick(seconds, camera, focus)
    },
    dispose: () => cleanup(ctx),
  }
}
