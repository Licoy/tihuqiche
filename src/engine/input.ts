import type { Input } from '../rider/types.ts'

export type Action = 'pause' | 'photo' | 'camera' | 'hud' | 'reset' | 'start'
const commands: Record<string, Action> = {
  Escape: 'pause', KeyP: 'photo', KeyC: 'camera', KeyH: 'hud', KeyR: 'reset',
}
const padActions: Record<number, Action> = { 8: 'hud', 9: 'start', 13: 'reset', 14: 'photo', 15: 'camera' }
const drive = new Set([
  'KeyW','KeyS','KeyA','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight',
  'Space','ShiftLeft','ShiftRight','KeyQ','KeyE','KeyF','KeyB','KeyG',
])
export interface Interactions {
  action(a: Action): void
  pan(dx: number, dy: number): void
  zoom(delta: number): void
  pick(x: number, y: number): void
  driving(): boolean
  shooting(): boolean
  blur(): void
}
export function controls(el: HTMLCanvasElement, hooks: Interactions) {
  const keys = new Set<string>()
  const pointers = new Map<number, { x: number; y: number; moved: number; key: string }>()
  const signal = new AbortController()
  const opts = { signal: signal.signal }
  const touched = new Map<number, string>()
  const clear = () => {
    keys.clear()
    pointers.clear()
    touched.clear()
  }
  window.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey) return
    if ((e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) && e.code !== 'Escape') return
    if (commands[e.code]) {
      if (!e.repeat) hooks.action(commands[e.code])
      return
    }
    if (drive.has(e.code) && (hooks.driving() || hooks.shooting())) {
      e.preventDefault()
      keys.add(e.code)
    }
  }, opts)
  window.addEventListener('keyup', e => keys.delete(e.code), opts)
  window.addEventListener('blur', () => { clear(); hooks.blur() }, opts)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { clear(); hooks.blur() }
  }, opts)
  el.addEventListener('contextmenu', e => e.preventDefault(), opts)
  el.addEventListener('wheel', e => {
    e.preventDefault()
    hooks.zoom(Math.sign(e.deltaY))
  }, { ...opts, passive: false })
  el.addEventListener('pointerdown', e => {
    const key = e.button === 0 ? 'KeyW' : e.button === 2 ? 'KeyS' : ''
    if (e.pointerType === 'mouse' && hooks.driving()) touched.set(e.pointerId, key)
    el.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, moved: 0, key })
    if (pointers.size > 1) pointers.forEach(p => p.moved = 20)
  }, opts)
  el.addEventListener('pointermove', e => {
    const p = pointers.get(e.pointerId)
    if (!p) return
    const dx = e.clientX - p.x, dy = e.clientY - p.y
    const other = [...pointers.values()].find(o => o !== p)
    if (other) {
      const sep = Math.hypot(p.x - other.x, p.y - other.y)
      hooks.zoom((sep - Math.hypot(e.clientX - other.x, e.clientY - other.y)) * .04)
    } else hooks.pan(dx, dy)
    p.moved += Math.hypot(dx, dy)
    p.x = e.clientX
    p.y = e.clientY
  }, opts)
  el.addEventListener('pointerup', e => {
    const p = pointers.get(e.pointerId)
    if (p && p.moved < 7) hooks.pick(p.x, p.y)
  }, opts)
  for (const kind of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
    window.addEventListener(kind, e => {
      pointers.delete(e.pointerId)
      touched.delete(e.pointerId)
    }, opts)
  }
  const touch = (e: PointerEvent, key: string) => {
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    touched.set(e.pointerId, key)
  }
  return { ...gamepad(keys, touched, hooks), touch, clear, destroy: () => signal.abort() }
}

function gamepad(keys: Set<string>, touched: Map<number, string>, hooks: Interactions) {
  let prev = new Set<string>()
  const poll = (dt: number): Input => {
    const pad = navigator.getGamepads?.().find(Boolean)
    const button = (n: number) => pad?.buttons[n]?.value ?? 0
    const pressed = (n: number) => button(n) > .3
    const axis = (n: number) => {
      const v = pad?.axes[n] ?? 0
      return Math.abs(v) > .12 ? v : 0
    }
    const next = new Set<string>()
    for (const [id, action] of Object.entries(padActions)) {
      if (!pressed(+id)) continue
      next.add(id)
      if (!prev.has(id)) hooks.action(action)
    }
    prev = next
    if (axis(2) || axis(3)) hooks.pan(axis(2) * 350 * dt, axis(3) * 350 * dt)
    const down = (...ids: string[]) => ids.some(k => keys.has(k) || [...touched.values()].includes(k))
    const turn = +down('KeyA','ArrowLeft') - +down('KeyD','ArrowRight')
    const sprint = down('ShiftLeft','ShiftRight') || pressed(1)
    return {
      pedal: Math.max(+(down('KeyW','ArrowUp') || sprint), button(7)),
      brake: Math.max(+down('KeyS','ArrowDown'), button(6)),
      steer: Math.min(1, Math.max(-1, turn - axis(0))), sprint,
      jump: down('Space') || pressed(0), glide: down('KeyG') || pressed(4),
      wingBrake: down('KeyB') || pressed(5), wheelie: down('KeyQ') || pressed(3),
      trick: down('KeyE') || pressed(2), tuck: down('KeyF') || pressed(12),
    }
  }
  return { poll }
}
