import type { Camera, PerspectiveCamera, Scene } from 'three'

export type Surface = 'road' | 'grass' | 'sand' | 'snow' | 'ice' | 'water' | 'dirt'
export type Weather = 'clear' | 'rain' | 'snow' | 'fog' | 'cloudy'
export interface Spawn { x: number; z: number; yaw: number }
export interface Ground { height: number; surface: Surface; blocked: boolean }
export interface RiderWorld {
  spawn: Spawn
  radius: number
  sample(x: number, z: number): Ground
}

export interface Outfit {
  bike: number
  color: string
  helmet: number
  glasses: number
  jersey: number
  pack: number
  tires: number
  light: number
}

export interface RiderOptions {
  scene: Scene
  world: RiderWorld
  outfit: Outfit
  map: number
  weather: Weather
  seed: number
  quality: number
}

export interface Input {
  pedal: number
  steer: number
  brake: number
  sprint: boolean
  jump: boolean
  glide: boolean
  wingBrake: boolean
  wheelie: boolean
  trick: boolean
  tuck: boolean
  draft?: number
  cargo?: number
}

export interface RiderState extends Spawn {
  y: number
  speed: number
  stamina: number
  distance: number
  airborne: boolean
  gliding: boolean
  crashed: boolean
  surface: Surface
  pitch: number
  lean: number
  steer: number
  grade: number
  slip: number
  altitude: number
  verticalSpeed: number
  cadence: number
  wheelie: number
  spin: number
  tricks: number
  tuck: number
  wingBrake: number
  braking: number
  frontContact: boolean
  rearContact: boolean
  pedaling: boolean
}

export interface ViewOptions {
  mode: number
  intro?: boolean
  race?: boolean
  shake?: boolean
  yaw?: number
  pitch?: number
  distance?: number
  fov?: number
  dynamicFov?: boolean
}

export interface Rider {
  readonly state: RiderState
  reset(spawn: Spawn): void
  step(dt: number, input: Input): void
  pose(dt: number): void
  view(camera: PerspectiveCamera, options: ViewOptions, dt: number): void
  crash(): void
  setOutfit(outfit: Outfit): void
  setWeather(weather: Weather): void
  dispose(): void
}

export interface BotState extends Spawn {
  y: number
  speed: number
  lean?: number
  pitch?: number
}

export interface Bot {
  pose(state: BotState, dt: number): void
  dispose(): void
}

export interface Sound {
  resume(): Promise<void>
  update(state: RiderState, camera: Camera, options: { volume: number; weather: Weather; map: number }): void
  dispose(): void
}
