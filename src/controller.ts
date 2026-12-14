import { watch } from 'vue'
import { Stage } from './engine/scene.ts'
import { controls, type Action } from './engine/input.ts'
import { nearest } from './game/route.ts'
import { get, openSaves, put } from './game/save.ts'
import { link, readLink, type Setup } from './game/config.ts'
import { graph, invalid, notify, problem, t, ui, type Page } from './state.ts'

let stage: Stage, control: ReturnType<typeof controls>, db: IDBDatabase
let request = 0, last = 0, timer = 0, previous: Page = 'hud'
let stopSettings: () => void
const now = () => new Promise(requestAnimationFrame)
function frame(time: number) {
  const dt = Math.min(.09, Math.max(0, (time - last) / 1000))
  last = time
  try {
    if (!ui.busy && !ui.error) {
      const input = control.poll(dt)
      if (ui.page === 'photo') stage.movePhoto(dt, input)
      if (ui.page === 'hud' && stage.simulate(dt, input)) finish()
      stage.draw(dt)
    }
    request = requestAnimationFrame(frame)
  } catch (e) { problem(e) }
}
async function load() {
  ui.busy = true
  await now()
  await now()
  await stage.load()
  ui.busy = false
  ui.ready = true
}
function refresh() {
  clearTimeout(timer)
  ui.busy = true
  timer = window.setTimeout(() => load().catch(problem), 110)
}

function open(page: Page) {
  control.clear()
  if (page === 'home') stage.end()
  if (page === 'photo') {
    previous = ui.page
    ui.photo.side = ui.photo.height = 0
  }
  if (page === 'explore') stage.plan()
  stage.center()
  ui.sharing = ''
  ui.page = page
}
function back() {
  if (ui.page === 'pause') open('hud')
  else if (ui.page === 'hud') open('pause')
  else if (ui.page === 'photo') open(previous)
  else open('home')
}
function start() {
  if (ui.busy) return
  if (invalid()) {
    open('explore')
    return notify(t('请选择至少 20 米的路线', 'Choose a route of at least 20 metres'))
  }
  ui.hud = true
  stage.start().catch(problem)
  open('hud')
}
function finish() {
  const record = stage.ride!.result()
  ui.results = [record, ...ui.results].slice(0, 100)
  put(db, 'records', ui.results).catch(problem)
  open('results')
}
function action(a: Action) {
  if (ui.busy || ui.error) return
  if (a === 'start' && ui.page === 'home') return start()
  if (a === 'start' || a === 'pause') return back()
  if (a === 'photo' && ui.page === 'photo') return back()
  if (a === 'photo' && (ui.page === 'pause' || ui.page === 'hud')) return open('photo')
  if (ui.page !== 'hud') return
  if (a === 'hud') ui.hud = !ui.hud
  if (a === 'reset') stage.reset()
  if (a === 'camera') {
    stage.center()
    ui.camera = (ui.camera + 1) % 6
  }
}
function change(value: Partial<Setup>) {
  const old = ui.setup
  const next = { ...old, ...value }
  ui.sharing = ''
  ui.setup = next
  const fields: (keyof Setup)[] = ['map','seed','hour','weather']
  if (fields.some(k => old[k] !== next[k])) refresh()
  else stage.plan()
}
function pick(x: number, y: number) {
  if (ui.page !== 'explore' || !graph.value || ui.busy) return
  const p = nearest(graph.value.points, { x, z: y }).node
  if (ui.point === 'via') {
    if (ui.setup.via.length === 6) return notify(t('最多可选 6 个途经点', 'Up to 6 waypoints'))
    change({ via: [...ui.setup.via, p] })
  } else {
    change({ [ui.point]: p })
    if (ui.point === 'start') ui.point = 'finish'
  }
}
async function share(setup = ui.setup) {
  const url = new URL(location.href)
  url.hash = link(setup)
  ui.sharing = url.href
  try {
    await navigator.clipboard.writeText(url.href)
    notify(t('骑行链接已复制', 'Ride link copied'))
  } catch (error) {
    console.error(error)
    notify(t('无法访问剪贴板，请手动复制链接', 'Clipboard unavailable, copy the link manually'))
  }
}
function capture() {
  stage.draw(0)
  stage.renderer.domElement.toBlob(blob => {
    if (!blob) return problem(Error('PNG encoding failed'))
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'pelican-' + Date.now() + '.png'
    a.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 30000)
  })
}
async function restore() {
  db = await openSaves()
  const [prefs, records] = await Promise.all([get(db, 'preferences'), get(db, 'records')])
  if (prefs) ui.prefs = prefs
  if (records) ui.results = records
  const hash = location.hash
  ui.setup = readLink(hash)
  ui.page = hash.startsWith('#ride=') ? 'explore' : 'home'
  stopSettings = watch(() => ui.prefs, () => {
    document.documentElement.lang = ui.prefs.language ? 'en' : 'zh-CN'
    put(db, 'preferences', ui.prefs).catch(problem)
  }, { deep: true, immediate: true })
}
export async function mount(canvas: HTMLCanvasElement) {
  ui.busy = true
  ui.ready = false
  ui.error = ''
  await restore()
  stage = new Stage(canvas)
  control = controls(canvas, {
    driving: () => ui.page === 'hud', shooting: () => ui.page === 'photo', action, pick,
    blur: () => { if (ui.page === 'hud') open('pause') },
    pan: (x, y) => stage.pan(x, y), zoom: d => stage.zoom(d),
  })
  window.addEventListener('resize', resize)
  canvas.addEventListener('webglcontextlost', lost)
  await load()
  request = requestAnimationFrame(frame)
  if (import.meta.env.PROD && 'serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(e => {
      console.error(e)
      notify(t('离线资源缓存失败', 'Offline cache failed'))
    })
  }
}
const lost = () => problem(Error(t('图形设备连接中断', 'Graphics context lost')))
const resize = () => stage.resize()
export function dispose(canvas: HTMLCanvasElement) {
  cancelAnimationFrame(request)
  clearTimeout(timer)
  stopSettings?.()
  window.removeEventListener('resize', resize)
  canvas.removeEventListener('webglcontextlost', lost)
  control?.destroy()
  stage?.dispose()
  db?.close()
}
export const game = {
  open, back, start, finish, change, capture, share, action, refresh,
  outfit: () => stage.rider!.setOutfit({ ...ui.prefs.outfit }),
  pan: (x: number) => stage.pan(x, 0), zoom: (v: number) => stage.zoom(v),
  touch: (e: PointerEvent, key: string) => control.touch(e, key),
}
