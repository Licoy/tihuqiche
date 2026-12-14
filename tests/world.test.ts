import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Land, startFor, type Point } from '../src/world/land.ts'
import { climate } from '../src/world/sky.ts'

function key(p: Point) { return p.x + ',' + p.z }

function connected(land: Land) {
  const edges = new Map<string, Set<string>>()
  for (const path of land.paths) {
    for (let i = 1; i < path.length; i++) {
      const a = key(path[i - 1]), b = key(path[i])
      if (!edges.has(a)) edges.set(a, new Set())
      if (!edges.has(b)) edges.set(b, new Set())
      edges.get(a)!.add(b)
      edges.get(b)!.add(a)
    }
  }
  const visited = new Set([key(startFor(land))])
  for (const node of visited) {
    for (const neighbor of edges.get(node)!) visited.add(neighbor)
  }
  assert.equal(visited.size, edges.size, 'every road is accessible from the initial position')
  assert.ok([...edges.values()].filter(e => e.size >= 3).length >= 10)
}

function grades(land: Land) {
  for (const path of land.paths) {
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1], b = path[i]
      const entry = land.sample(a.x, a.z), exit = land.sample(b.x, b.z)
      const dist = Math.hypot(b.x - a.x, b.z - a.z)
      assert.ok(Math.abs(entry.height - exit.height) / dist < .22)
      assert.equal(entry.surface, 'road')
      assert.equal(exit.surface, 'road')
      assert.equal(entry.blocked || exit.blocked, false)
    }
  }
}

test('all eight worlds have connected, rideable roads and distinct starting views', () => {
  const starts = new Set()
  for (let map = 0; map < 8; map++) {
    const land = new Land(map, 2026), p = startFor(land)
    starts.add(key(p))
    connected(land)
    grades(land)
    assert.equal(land.sample(p.x - 3 * Math.sin(p.yaw), p.z - 3 * Math.cos(p.yaw)).surface, 'road')
    assert.ok(land.sample(-140, 0).blocked)
  }
  assert.equal(starts.size, 8)
})

test('coastal shallows, deep sea and the polar ice sheet have different traction and boundaries', () => {
  const coast = new Land(0, 2026)
  assert.deepEqual(coast.sample(0, 0), { height: 8, surface: 'road', blocked: false })
  assert.equal(coast.sample(-76, 0).surface, 'water')
  assert.equal(coast.sample(-76, 0).blocked, true)
  const shallow = Array.from({ length: 60 }, (_, i) => coast.sample(-12 - i * .2, 0))
  assert.ok(shallow.some(p => p.surface === 'water' && !p.blocked))
  const polar = new Land(7, 2026)
  assert.deepEqual(polar.sample(-111, 12), { height: 0, surface: 'ice', blocked: false })
})

test('rotated obstacles block only the occupied road shoulder, including across spatial cells', () => {
  const land = new Land(0, 31)
  land.block({ x: 15, z: 8 }, .12, { depth: 6, yaw: Math.PI / 2 })
  assert.ok(land.sample(20, 8.19).blocked)
  assert.ok(land.sample(10, 7.91).blocked)
  assert.equal(land.sample(15, 9).blocked, false)
})

test('weather changes visibility and the sun moves continuously through the day', () => {
  const day = climate({ map: 0, hour: 12, weather: 'clear' })
  const dusk = climate({ map: 0, hour: 18, weather: 'clear' })
  const night = climate({ map: 0, hour: 22, weather: 'clear' })
  const fog = climate({ map: 0, hour: 12, weather: 'fog' })
  assert.ok(day.daylight > dusk.daylight && dusk.daylight > night.daylight)
  assert.ok(day.fog.density < fog.fog.density)
  assert.ok(day.sun.y > dusk.sun.y)
})
