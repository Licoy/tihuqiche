import * as T from 'three'
import type { Ground, Land, Point } from './land.ts'

type Weather = 'clear' | 'rain' | 'snow' | 'fog' | 'cloudy'
export interface WorldOptions {
  scene: T.Scene
  renderer: T.WebGLRenderer
  map: number
  seed: number
  hour: number
  weather: Weather
  quality: number
}
export interface World {
  readonly hour: number
  spawn: Point & { yaw: number }
  paths: Point[][]
  center: Point
  radius: number
  sample(x: number, z: number): Ground
  update(dt: number, camera: T.PerspectiveCamera, focus: T.Vector3, riding?: boolean): void
  dispose(): void
}

export type Tick = (time: number, camera: T.PerspectiveCamera, focus: T.Vector3) => void
export interface Context extends WorldOptions {
  group: T.Group
  land: Land
  textures: Awaited<ReturnType<typeof loadTextures>>
  random: () => number
  sun: T.Vector3
  daylight: number
  overcast: number
  fog: T.FogExp2
  animate: Tick[]
  release: (() => void)[]
}

export async function loadTextures({ quality, map }: WorldOptions) {
  const loader = new T.TextureLoader()
  const files = {
    sky: 'kloofendal_48d_partly_cloudy_puresky', dusk: 'kloppenheim_06_puresky',
    stars: 'qwantani_night_puresky', environment: 'daylight',
    road: 'clean_asphalt_diff', aggregate: 'asphalt_02_diff', roadN: 'clean_asphalt_nor_gl',
    rock: 'rock_face_03_diff', rockN: 'rock_face_03_nor_gl',
    grass: 'grass_ground_diff', sand: 'coast_sand_01_diff',
    soilN: map === 7 ? 'snow_02_nor_gl' : 'grass_ground_nor_gl',
    snow: 'snow_02_diff', trunk: 'palm_tree_bark_diff', waves: 'swell',
  }
  const pairs = await Promise.all(Object.entries(files).map(async ([name, file]) => {
    const t = await loader.loadAsync(import.meta.env.BASE_URL + 'world/' + file + '.webp')
    t.wrapS = T.RepeatWrapping
    if (!['sky', 'stars', 'dusk', 'environment'].includes(name)) t.wrapT = T.RepeatWrapping
    if (!name.endsWith('N') && name !== 'waves') t.colorSpace = T.SRGBColorSpace
    if (name === 'environment') t.mapping = T.EquirectangularReflectionMapping
    t.anisotropy = [1, 2, 4, 8][quality]
    return [name, t]
  }))
  return Object.fromEntries(pairs) as Record<keyof typeof files, T.Texture>
}
