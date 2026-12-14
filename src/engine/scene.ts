import {
  ACESFilmicToneMapping, PerspectiveCamera, Scene, Vector3, WebGLRenderer,
} from 'three'
import { createWorld } from '../world/index.ts'
import { createRider, createBot, createSound } from '../rider/index.ts'
import type { Rider, Bot, Input, Sound } from '../rider/types.ts'
import type { World } from '../world/shared.ts'
import { atDistance, nearest, planner } from '../game/route.ts'
import { Ride } from '../game/run.ts'
import { course, graph, roads, stats, ui } from '../state.ts'
import { chart, chartCamera, outline, telemetry } from './cartography.ts'
import { Resolution } from './resolution.ts'
import { guidance } from './guidance.ts'
import { lens } from './lens.ts'

const colours = ['#158cf2','#e1b922','#52c98d','#de486b','#3e455d','#df8132','#edeef8']
export class Stage {
  renderer: WebGLRenderer
  camera = new PerspectiveCamera(60, 1, .045, 1800)
  scene = new Scene()
  world?: World
  rider?: Rider
  sound?: Sound
  network?: ReturnType<typeof planner>
  bots: Bot[] = []
  ride?: Ride
  private resolution = new Resolution()
  private markers?: ReturnType<typeof guidance>
  private post: ReturnType<typeof lens>
  private lastTick = 0
  private orbit = { angle: 0, zoom: 1.82 }
  private dirty = true
  private yaw = 0
  private pitch = 0
  private distance?: number
  private poseClock = 0

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new WebGLRenderer({ canvas, antialias: ui.prefs.quality >= 2, powerPreference: 'high-performance' })
    this.renderer.toneMapping = ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.12
    this.post = lens(this.renderer)
    this.resize()
  }
  resize() {
    this.camera.aspect = innerWidth / innerHeight
    this.rescale()
    this.renderer.setSize(innerWidth, innerHeight, false)
    this.camera.updateProjectionMatrix()
    this.dirty = true
  }
  private rescale() {
    const cap = Math.min(devicePixelRatio, [.76, 1, 1.45, 2][ui.prefs.quality])
    const scale = ui.page === 'hud' ? this.resolution.scale : 1
    if (this.renderer.getPixelRatio() !== cap * scale) this.renderer.setPixelRatio(cap * scale)
  }
  async load() {
    const scene = new Scene()
    const { map, seed, weather, hour } = ui.setup
    const { quality, outfit } = ui.prefs
    this.resize()
    const world = await createWorld({ scene, renderer: this.renderer, map, seed, hour, weather, quality })
    const rider = await createRider({ world, scene, map, seed, weather, quality, outfit: { ...outfit } })
    this.release()
    this.scene = scene
    this.world = world
    this.rider = rider
    this.network = planner(world)
    roads.value = outline(world.paths)
    this.orbit = { angle: 0, zoom: 1.82 }
    this.plan()
    this.draw(0)
    await this.renderer.compileAsync(scene, this.camera)
  }
  plan() {
    if (!this.network) return
    course.value = this.network.plan(ui.setup)
    this.dirty = true
  }
  start() {
    this.end()
    this.sound ??= createSound()
    this.resolution = new Resolution()
    this.ride = new Ride(JSON.parse(JSON.stringify(ui.setup)), course.value!)
    this.rider!.reset(this.ride.course.spawn)
    // Restart and replay bypass the menu frame that normally restores departure time.
    const { x, y, z } = this.rider!.state
    this.world!.update(0, this.camera, new Vector3(x, y, z), false)
    ui.countdown = this.ride.setup.mode === 1 ? 3 : 0
    if (this.ride.target) {
      this.markers = guidance(this.world!)
      this.scene.add(this.markers.group)
    }
    this.bots = this.ride.bots.map((bot, i) => {
      const outfit = { ...ui.prefs.outfit, color: colours[i], helmet: 1 + i % 3, jersey: 1 + i % 3 }
      const model = createBot(this.scene, outfit)
      model.pose(bot, 0)
      return model
    })
    this.lastTick = 0
    stats.value = telemetry(this.ride, this.rider!.state, ui.setup.hour)
    return this.sound.resume()
  }
  reset() {
    const ride = this.ride!
    const state = this.rider!.state
    const point = ride.target ? atDistance(ride.course, ride.progress) : nearest(this.network!.nodes, state)
    const yaw = 'yaw' in point ? point.yaw : state.yaw
    this.rider!.reset({ x: point.x, z: point.z, yaw })
    ride.reset(state)
    stats.value = telemetry(ride, state, this.world!.hour)
    this.center()
  }
  center() {
    this.yaw = this.pitch = 0
    this.distance = undefined
  }
  pan(dx: number, dy: number) {
    if (ui.page === 'explore') {
      this.orbit.angle -= dx * .006
      this.dirty = true
    } else if (['hud','photo','gear'].includes(ui.page)) {
      this.yaw -= dx * .006
      this.pitch = Math.max(-.55, Math.min(1.3, this.pitch + dy * .005))
      this.poseClock = 2
    }
  }
  zoom(delta: number) {
    if (ui.page === 'explore') {
      this.orbit.zoom = Math.max(.52, Math.min(3.2, this.orbit.zoom + delta * .11))
      this.dirty = true
    }
    if (ui.page === 'photo') ui.photo.distance = Math.max(1, Math.min(24, ui.photo.distance + delta * .45))
    if (ui.page === 'hud' || ui.page === 'gear') {
      const begin = ui.page === 'hud' ? 4.8 : innerWidth <= innerHeight ? 7.65 : 4.3
      this.distance = Math.max(1.4, Math.min(12, (this.distance ?? begin) + delta * .35))
    }
  }
  movePhoto(dt: number, input: Input) {
    const v = dt * 3.2
    const { height, side, distance } = ui.photo
    ui.photo.side = Math.max(-15, Math.min(15, side - input.steer * v))
    ui.photo.height = Math.max(-10, Math.min(15, height + (+input.trick - +input.wheelie) * v))
    ui.photo.distance = Math.max(1, Math.min(24, distance + (input.brake - input.pedal) * v))
  }
  simulate(dt: number, input: Input) {
    const rider = this.rider!, ride = this.ride!
    if (ui.countdown > 0) {
      ui.countdown = Math.max(0, ui.countdown - dt)
      return
    }
    this.resolution.sample(dt)
    const wasCrashed = rider.state.crashed
    rider.step(dt, ride.input(input))
    ride.step(dt, rider.state)
    if (ride.impact) rider.crash()
    if (ui.prefs.haptics && !wasCrashed && rider.state.crashed) navigator.vibrate?.(120)
    this.bots.forEach((bot, i) => {
      const p = ride.bots[i]
      p.y = this.world!.sample(p.x, p.z).height
      bot.pose(p, dt)
    })
    this.lastTick += dt
    if (this.lastTick >= .05 || ride.outcome) {
      this.lastTick = 0
      stats.value = telemetry(ride, rider.state, this.world!.hour)
    }
    return ride.outcome
  }
  private view(dt: number) {
    const camera = this.camera, world = this.world!, rider = this.rider!
    if (ui.page === 'explore') {
      const target = chartCamera(camera, world, this.orbit)
      if (this.dirty) graph.value = chart(camera, world, course.value!)
      this.dirty = false
      return target
    }
    camera.far = 1800
    if (camera.view?.enabled) camera.clearViewOffset()
    if (ui.page === 'hud' && (this.poseClock -= dt) <= 0) {
      this.yaw *= Math.exp(-dt * 3)
      this.pitch *= Math.exp(-dt * 3)
    }
    const photo = ui.page === 'photo'
    const gear = ui.page === 'gear'
    const portrait = innerWidth <= innerHeight
    const { shake, dynamicFov } = ui.prefs
    rider.view(camera, {
      mode: photo || gear ? 6 : ui.camera, race: ui.setup.mode === 1, intro: !this.ride && !gear,
      yaw: this.yaw + (gear ? 1.2 : 0), pitch: this.pitch,
      fov: photo ? ui.photo.fov : gear ? 44 : undefined, dynamicFov, shake,
      distance: photo ? ui.photo.distance : gear ? this.distance ?? (portrait ? 7.65 : 4.3) : this.distance,
    }, dt)
    if (photo) {
      camera.translateX(ui.photo.side)
      camera.position.y += ui.photo.height
      const surface = world.sample(camera.position.x, camera.position.z)
      camera.position.y = Math.max(surface.height + .14, camera.position.y)
      camera.updateMatrixWorld()
    }
    if (gear) {
      const shift = portrait ? 0 : -Math.min(218, innerWidth * .22)
      camera.setViewOffset(innerWidth, innerHeight, shift, portrait ? innerHeight * .264 : 0, innerWidth, innerHeight)
    }
    const { x, y, z } = rider.state
    return new Vector3(x, y, z)
  }
  draw(dt: number) {
    if (!this.world || !this.rider) return
    this.rescale()
    const active = ui.page === 'hud'
    const photo = ui.page === 'photo'
    const tick = this.ride && !active ? 0 : dt
    if (this.ride) this.markers?.update(this.ride, active && ui.hud)
    this.rider.pose(tick)
    const focus = this.view(dt)
    this.world.update(tick, this.camera, focus, !!this.ride)
    this.sound?.update(this.rider.state, this.camera, {
      volume: active ? ui.prefs.volume / 100 : 0, map: ui.setup.map, weather: ui.setup.weather,
    })
    const blur = active && ui.prefs.motionBlur ? Math.max(0, (this.rider.state.speed - 6) * .026) : 0
    this.post.draw(this.scene, this.camera, { speed: blur, focus: ui.photo.focus, aperture: photo ? ui.photo.aperture : 0 })
  }
  end() {
    this.center()
    this.markers?.dispose()
    this.markers = undefined
    this.ride = undefined
    this.bots.forEach(b => b.dispose())
    this.bots = []
    this.rider?.reset(this.world!.spawn)
  }
  private release() {
    this.end()
    this.rider?.dispose()
    this.world?.dispose()
    this.renderer.renderLists.dispose()
  }
  dispose() {
    this.release()
    this.sound?.dispose()
    this.post.dispose()
    this.renderer.dispose()
  }
}
