import type { Outfit, Weather } from '../rider/types.ts'

export const maps = [
  ['蔚蓝海岸', 'Azure Coast'], ['阿尔卑斯', 'The Alps'], ['北境森林', 'Northern Forest'],
  ['霓虹都市', 'Neon City'], ['赤岩峡谷', 'Red Canyon'], ['樱花小镇', 'Sakura Town'],
  ['热带群岛', 'Tropical Isles'], ['极光雪原', 'Aurora Plains'],
]
export const modes = [
  ['自由漫游', 'Free ride'], ['公路竞速', 'Road race'], ['极速下山', 'Downhill'],
  ['鹈鹕速递', 'Express delivery'], ['极限特技', 'Freestyle'], ['随机冒险', 'Adventure'],
]
export const skies = {
  clear: ['晴', 'Clear'], cloudy: ['多云', 'Cloudy'], fog: ['雾', 'Fog'],
  rain: ['雨', 'Rain'], snow: ['雪', 'Snow'],
}
export const cameras = [
  ['追尾', 'Chase'], ['第一人称', 'First person'], ['贴地', 'Low angle'],
  ['侧方', 'Side'], ['无人机', 'Drone'], ['电影', 'Cinematic'],
]
export type Point = { x: number; z: number }
export interface Setup {
  map: number
  seed: number
  weather: Weather
  hour: number
  mode: number
  rivals: number
  laps: number
  cargo: number
  stops: number
  route: number
  start?: Point
  via: Point[]
  finish?: Point
}
export interface Prefs {
  language: 0 | 1
  quality: number
  volume: number
  shake: boolean
  haptics: boolean
  dynamicFov: boolean
  motionBlur: boolean
  outfit: Outfit
}
export const initial: Setup = {
  map: 0, seed: 2026, weather: 'clear', hour: 8, mode: 0, rivals: 4, laps: 1,
  cargo: 4, stops: 3, route: 0, via: [],
}
export const standard: Outfit = {
  bike: 0, color: '#e23916', helmet: 0, glasses: 0, jersey: 0, pack: 0, tires: 0, light: 0,
}
export function randomize(s: Setup, key: 'all' | 'map' | 'seed' | 'hour' | 'weather' | 'mode' | 'route') {
  const roll = (n: number, prev: number) => (prev + 1 + Math.floor(Math.random() * (n - 1))) % n
  const next = { ...s }
  const weather = Object.keys(skies) as Weather[]
  if (key === 'all' || key === 'weather') next.weather = weather[roll(weather.length, weather.indexOf(s.weather))]
  if (key === 'all' || key === 'hour') next.hour = roll(24, s.hour)
  if (key === 'all' || key === 'mode') next.mode = roll(modes.length, s.mode)
  if (key === 'all' || key === 'seed') next.seed = roll(1000000, s.seed)
  if (key === 'all' || key === 'map') next.map = roll(maps.length, s.map)
  if (key === 'all' || key === 'route') next.route = roll(1000000, s.route)
  if (key !== 'hour' && key !== 'weather' && key !== 'mode') {
    next.start = next.finish = undefined
    next.via = []
  }
  return next
}

export function link(s: Setup) {
  return '#ride=' + encodeURIComponent(JSON.stringify(s))
}
export function readLink(hash: string): Setup {
  if (!hash.startsWith('#ride=')) return { ...initial, via: [] }
  if (hash.length > 3000) throw Error('Invalid route link')
  const s = JSON.parse(decodeURIComponent(hash.slice(6)))
  const whole = (k: string, lo: number, hi: number) => Number.isInteger(s[k]) && s[k] >= lo && s[k] <= hi
  const point = (p: Point) => p && Number.isFinite(p.x) && Math.abs(p.x) < 5000 && Number.isFinite(p.z) && Math.abs(p.z) < 5000
  if (!s || !whole('map', 0, 7) || !whole('hour', 0, 23) || !whole('mode', 0, 5)
    || !whole('seed', 0, 999999) || !whole('route', 0, 999999)
    || !whole('rivals', 1, 7) || !whole('laps', 1, 5) || !whole('cargo', 1, 12) || !whole('stops', 2, 6)
    || typeof s.weather !== 'string' || !Object.hasOwn(skies, s.weather)
    || !Array.isArray(s.via) || s.via.length > 6 || !s.via.every(point)
    || (s.start !== undefined && !point(s.start)) || (s.finish !== undefined && !point(s.finish))) {
    throw Error('Invalid route link')
  }
  const clone = (p: Point) => p && { x: p.x, z: p.z }
  return {
    map: s.map, seed: s.seed, hour: s.hour, mode: s.mode, weather: s.weather, route: s.route,
    cargo: s.cargo, laps: s.laps, rivals: s.rivals, stops: s.stops,
    start: clone(s.start), via: s.via.map(clone), finish: clone(s.finish),
  }
}
