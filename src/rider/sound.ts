import { Vector3 } from 'three'
import { habitat } from './habitat.ts'
import { clamp } from './dynamics.ts'
import type { Sound } from './types.ts'

function noise(ctx: AudioContext) {
  const b = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate)
  const data = b.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  return b
}

function layer(ctx: AudioContext, target: AudioNode, wave: AudioBuffer) {
  const src = ctx.createBufferSource(), gain = ctx.createGain(), filter = ctx.createBiquadFilter()
  gain.gain.value = 0
  filter.type = 'bandpass'
  src.buffer = wave
  src.loop = true
  src.connect(filter).connect(gain).connect(target)
  src.start(0, Math.random() * 2)
  return (hz: number, volume: number, rate = 1) => {
    filter.frequency.setTargetAtTime(hz, ctx.currentTime, .14)
    gain.gain.setTargetAtTime(volume, ctx.currentTime, .12)
    src.playbackRate.setTargetAtTime(rate, ctx.currentTime, .12)
  }
}

function tap(ctx: AudioContext, node: AudioNode, tone: [number, number, number]) {
  const [hz, volume, duration] = tone
  const src = ctx.createOscillator(), gain = ctx.createGain(), start = ctx.currentTime
  src.type = 'triangle'
  src.frequency.setValueAtTime(hz, start)
  src.frequency.exponentialRampToValueAtTime(hz * .38, start + duration)
  gain.gain.setValueAtTime(volume, start)
  gain.gain.exponentialRampToValueAtTime(.0001, start + duration)
  src.connect(gain).connect(node)
  src.start()
  src.stop(start + duration)
}

function audio(ctx: AudioContext): Sound['update'] {
  const master = ctx.createGain(), spatial = ctx.createPanner()
  spatial.distanceModel = 'inverse'
  spatial.refDistance = 3
  spatial.connect(master).connect(ctx.destination)
  master.gain.value = 0
  const samples = noise(ctx)
  const wind = layer(ctx, master, samples), tyre = layer(ctx, spatial, samples)
  const air = layer(ctx, master, samples), skid = layer(ctx, spatial, samples)
  const direction = new Vector3()
  const flutter = layer(ctx, spatial, samples)
  const song = habitat(ctx, master, spatial)
  let muted = true
  let click = 0, crashed = false, jumping = false
  return (s, camera, opts) => {
    const t = ctx.currentTime, listener = ctx.listener
    if (opts.volume <= 0) {
      if (!muted) master.gain.setTargetAtTime(0, t, .034)
      muted = true
      return
    }
    muted = false
    song(opts.map, s.gliding)
    camera.getWorldDirection(direction)
    const p = camera.position
    listener.positionX.value = p.x
    listener.positionY.value = p.y
    listener.positionZ.value = p.z
    listener.forwardX.value = direction.x
    listener.forwardY.value = direction.y
    listener.forwardZ.value = direction.z
    spatial.positionX.value = s.x
    spatial.positionY.value = s.y + .4
    spatial.positionZ.value = s.z
    master.gain.setTargetAtTime(clamp(opts.volume), t, .068)
    const speed = clamp(s.speed / 18), ground = s.airborne ? 0 : speed
    const rain = opts.weather === 'rain', coast = opts.map === 0 || opts.map === 6
    const swell = .5 + .5 * Math.sin(t * .7)
    const spread = s.gliding ? 1 : s.wingBrake
    const wing = Math.max(0, Math.sin(t * 5 + .36))
    flutter(330 + 210 * wing, spread * (.13 + .46 * wing ** 2), .64 + .38 * wing)
    air(rain ? 2400 : coast ? 510 : 348, rain ? .19 : coast ? .1 + .21 * swell : .062)
    wind(216 + speed * 410, speed * (.53 + s.wingBrake * .36) + (s.gliding ? .23 : 0), .88 + speed)
    const wet = s.surface === 'water' || rain
    const rolling = wet ? 1570 : s.surface === 'road' ? 764 : 290
    tyre(rolling + speed * 240, ground * (wet ? .57 : .41), .67 + speed * 1.6)
    skid(1750, clamp(Math.abs(s.slip) / 4 + s.braking) * ground * .3)
    if (t >= click && ground > .03) {
      tap(ctx, spatial, [s.pedaling ? 890 : 2190, .06 * ground, .018])
      click = t + (s.pedaling ? 10 / Math.max(12, s.cadence) : .016 / ground)
    }
    if (s.crashed && !crashed) tap(ctx, spatial, [206, .56, .42])
    if (jumping && !s.airborne) tap(ctx, spatial, [148, .28, .18])
    crashed = s.crashed
    jumping = s.airborne
  }
}

export function createSound(): Sound {
  let context: AudioContext | undefined, update: Sound['update'] | undefined
  return {
    async resume() {
      if (!context) {
        context = new AudioContext()
        update = audio(context)
      }
      await context.resume()
    },
    update(s, camera, options) { update?.(s, camera, options) },
    dispose() {
      if (context) void context.close()
      context = undefined
      update = undefined
    },
  }
}
