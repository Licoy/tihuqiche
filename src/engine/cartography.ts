import { PerspectiveCamera, Vector3 } from 'three'
import { atDistance, type Course } from '../game/route.ts'
import type { Point } from '../game/config.ts'
import type { World } from '../world/shared.ts'
import type { Ride } from '../game/run.ts'
import type { RiderState } from '../rider/types.ts'

export const outline = (paths: Point[][]) => paths.map(path => path.map((p, i) =>
  (i ? 'L' : 'M') + p.x.toFixed(1) + ' ' + p.z.toFixed(1)).join('')).join('')

export function chartCamera(camera: PerspectiveCamera, world: World, orbit: { angle: number; zoom: number }) {
  const { center, radius } = world
  const portrait = innerHeight >= innerWidth
  const target = new Vector3(center.x, 8, center.z)
  const d = radius * orbit.zoom * (portrait ? 1.56 : Math.max(1, 1.42 / camera.aspect))
  camera.far = 3600
  camera.fov = portrait ? 54 : 51
  camera.position.set(center.x + Math.sin(orbit.angle) * d * .52, d, center.z + Math.cos(orbit.angle) * d * .52)
  camera.lookAt(target)
  const shift = portrait ? 0 : Math.min(innerWidth * .24, 215)
  camera.setViewOffset(innerWidth, innerHeight, -shift, portrait ? innerHeight * .274 : innerHeight * .036, innerWidth, innerHeight)
  camera.updateMatrixWorld()
  return target
}

type Projection = { x: number; z: number; node: Point }
export interface Chart { roads: string; course: string; points: Projection[]; stops: Projection[] }
export function chart(camera: PerspectiveCamera, world: World, course: Course): Chart {
  const vector = new Vector3()
  function project(p: Point) {
    const y = world.sample(p.x, p.z).height
    vector.set(p.x, y + 1, p.z).project(camera)
    return { x: innerWidth * (.5 + vector.x / 2), z: innerHeight * (.5 - vector.y / 2), node: { x: p.x, z: p.z } }
  }
  const lines = world.paths.map(p => p.map(project))
  return {
    roads: outline(lines), course: outline([course.path.map(project)]),
    points: lines.flat(), stops: [course.spawn, ...course.stops].map(project),
  }
}

export function telemetry(run: Ride, rider: RiderState, hour: number) {
  const { speed, stamina, yaw, x, z, y, crashed, gliding } = rider
  const { count, score, combo, rank, draft, topSpeed, cargo, remaining, lap, laps, distance, event, objective, challenge } = run
  const target = run.target
  const guide = run.guide
  const heading = Math.atan2(guide.x - x, z - guide.z) + yaw
  const path = [guide]
  for (let d = 24; d < 145 && d + run.progress < run.course.length; d += 5) path.push(atDistance(run.course, run.progress + d))
  return {
    hour, speed, stamina, yaw, x, z, y, count, score, combo, rank, draft, topSpeed, cargo, remaining,
    lap, laps, distance, event, objective, challenge, heading, crashed, gliding, guide, target,
    seconds: run.limit ? Math.max(0, run.limit - run.elapsed) : run.elapsed,
    toStop: target ? target.d - run.progress : 0,
    nearby: outline([path]), rivals: run.bots.map(({ x, z }) => ({ x, z })),
    grade: rider.grade, tricks: rider.tricks, wheelie: rider.wheelie,
  }
}
