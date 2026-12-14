import { Resolution } from '../src/engine/resolution.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import { initial, link, readLink, type Setup } from '../src/game/config.ts'
import { Ride } from '../src/game/run.ts'
import { atDistance, planner } from '../src/game/route.ts'
import { Land, spawn } from '../src/world/land.ts'
import type { RiderState } from '../src/rider/types.ts'

const land = new Land(initial.map, initial.seed)
const roads = planner({ paths: land.paths, spawn, sample: (x, z) => land.sample(x, z) })
function start(params: Partial<Setup>) {
  const setup = { ...initial, ...params }
  return new Ride(setup, roads.plan(setup))
}
function move(run: Ride, d: number, odometer: number, ticks = .1) {
  const p: Partial<RiderState> = { ...atDistance(run.course, d), distance: odometer, speed: 10 }
  run.step(ticks, p as RiderState)
}
test('share links reproduce setup, route and all waypoints, reject invalid fields', () => {
  const setup = { ...initial, mode: 3, via: [{ x: 7, z: 28 }], finish: { x: 20, z: 50 } }
  assert.deepEqual(roads.plan(setup), roads.plan(readLink(link(setup))))
  assert.throws(() => readLink(link({ ...setup, seed: -2 })))
  assert.throws(() => readLink(link({ ...setup, map: 38 })))
  assert.throws(() => readLink(link({ ...setup, finish: { x: Infinity, z: 55 } })))
})
test('players can rejoin ahead after riding off route, without skipping stops', () => {
  const run = start({ mode: 3 })
  const first = run.target.d
  move(run, first * .75, first * .8)
  assert.ok(run.progress >= first * .7)
  move(run, run.course.length, run.course.length)
  assert.equal(run.count, 0)
  move(run, first, run.course.length * 2)
  assert.equal(run.count, 1)
  assert.ok(run.cargo < run.setup.cargo)
})
test('a circuit requires two full laps and cannot finish at the start', () => {
  const run = start({ mode: 1, laps: 2 })
  const { length, path } = run.course
  assert.ok(length > 100)
  assert.equal(path[0].x, path.at(-1)?.x)
  move(run, 0, 0)
  assert.equal(run.lap, 1)
  for (const point of path) move(run, point.d, point.d)
  assert.equal(run.lap, 2)
  assert.equal(run.outcome, undefined)
  for (const point of path) move(run, point.d, length + point.d)
  assert.equal(run.outcome, 'complete')
})
test('free ride never ends on arrival and coincident manual stops have zero length', () => {
  const run = start({ mode: 0, finish: { x: 0, z: -50 } })
  for (const p of run.course.path) move(run, p.d, p.d)
  assert.equal(run.target, undefined)
  assert.equal(run.outcome, undefined)
  assert.equal(roads.plan({ ...initial, mode: 2, start: spawn, finish: spawn }).length, 0)
})
test('downhill uses real altitude, and time limits and adventure events take effect', () => {
  const hill = start({ mode: 2 })
  assert.ok(hill.course.drop > 5)
  move(hill, 0, 0, hill.limit)
  assert.equal(hill.outcome, 'timeout')
  const trip = start({ mode: 5 })
  assert.equal(trip.event, -1)
  move(trip, 0, 0, 11)
  assert.ok(trip.event >= 0)
  move(trip, 0, 0, 12)
  assert.equal(trip.event, -1)
})
test('landing tricks adds combo points, a crash breaks the combo', () => {
  const tricks = start({ mode: 4 })
  const s = { ...spawn, distance: 0, speed: 5, airborne: true, tricks: 0 } as RiderState
  tricks.step(.6, s)
  tricks.step(.1, { ...s, airborne: false, tricks: 1 })
  assert.ok(tricks.score >= 500)
  tricks.step(.9, { ...s, wheelie: 1 })
  assert.equal(tricks.combo, 2)
  tricks.step(.1, { ...s, crashed: true })
  assert.equal(tricks.combo, 0)
})


test('dynamic rendering scale ignores short dips, is bounded and recovers gradually', () => {
  const scale = new Resolution()
  const run = (fps: number, seconds: number) => {
    for (let i=0;i<fps*seconds;i++) scale.sample(1/fps)
  }
  run(20, 1)
  assert.equal(scale.scale, 1)
  run(20, 4)
  assert.equal(scale.scale, .9)
  run(20, 50)
  assert.equal(scale.scale, .7)
  run(60, 55)
  assert.equal(scale.scale, 1)
})

test('custom free ride and trick starts follow the selected road, default start retains the map heading', () => {
  const corner = { x: 100, z: 0 }
  const plan = planner({
    spawn, paths: [[spawn, corner, {x: 150, z: 0}]],
    sample: () => ({ height: 0, blocked: false }),
  })
  for (const mode of [0, 4]) {
    const custom = plan.plan({ ...initial, mode, start: corner })
    assert.equal(custom.length, 0)
    assert.equal(Math.abs(custom.spawn.yaw), Math.PI / 2)
    assert.equal(plan.plan({ ...initial, mode }).spawn.yaw, spawn.yaw)
    const directed = plan.plan({ ...initial, mode, start: corner, finish: {x: 150, z: 0} })
    assert.equal(directed.spawn.yaw, -Math.PI / 2)
  }
})
