import { reactive, shallowRef } from 'vue'
import { initial, standard, type Prefs, type Setup } from './game/config.ts'
import type { RideRecord } from './game/run.ts'
import type { Course } from './game/route.ts'
import type { Chart, telemetry } from './engine/cartography.ts'

export type Page = 'home' | 'explore' | 'gear' | 'settings' | 'records' | 'hud' | 'pause' | 'photo' | 'results'
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const preferences: Prefs = {
  language: 0, quality: matchMedia('(pointer:coarse)').matches ? 1 : 2,
  volume: 65, shake: !reduced, haptics: true, dynamicFov: !reduced, motionBlur: false,
  outfit: { ...standard },
}
export const ui = reactive({
  page: 'home' as Page, busy: true, error: '', notice: '', ready: false,
  prefs: preferences, setup: { ...initial } as Setup, results: [] as RideRecord[],
  point: 'start' as 'start' | 'via' | 'finish', hud: true, camera: 0, countdown: 0,
  photo: { fov: 47, focus: 4, aperture: 4, distance: 4, side: 0, height: 0 },
  sharing: '', touch: matchMedia('(any-pointer:coarse)').matches,
})
export const graph = shallowRef<Chart>()
export const course = shallowRef<Course>()
export const stats = shallowRef<ReturnType<typeof telemetry>>()
export const roads = shallowRef('')
export const t = (zh: string, en: string) => ui.prefs.language ? en : zh
export const duration = (v: number) => [Math.floor(v / 60), Math.floor(v % 60)].map(n => String(n).padStart(2, '0')).join(':')
export const length = (d: number) => d >= 1000 ? (d / 1000).toFixed(2) + ' km' : Math.round(d) + ' m'
export const clock = () => String(ui.setup.hour).padStart(2, '0') + ':00'
export const invalid = () => {
  if (!course.value) return true
  const s = ui.setup
  const required = !!(s.finish || s.via.length || s.route || ![0, 4].includes(s.mode))
  return required && course.value.length < 20
}

let noticeId: number
export function notify(message: string) {
  ui.notice = message
  clearTimeout(noticeId)
  noticeId = window.setTimeout(() => ui.notice = '', 3200)
}
export function problem(error: unknown) {
  console.error(error)
  const msg = error instanceof Error ? error.message : String(error)
  ui.error = msg
  ui.busy = false
}
