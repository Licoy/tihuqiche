import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Land, startFor } from '../src/world/land.ts'
import { simulateTraffic } from '../src/world/traffic.ts'

const key = (flow: ReturnType<typeof simulateTraffic>) => flow.cars.map(c => [c.x, c.z, c.yaw, c.speed, c.tint])

for (const map of [3, 5]) {
  const name = map === 3 ? '都市' : '小镇'
  test(name + '车流可复现，双向分车道，前方可见且避开出生点，暂停时间不前进', () => {
    const land = new Land(map, 2026)
    const p = startFor(land)
    const first = simulateTraffic(land, 2026)
    const second = simulateTraffic(land, 2026)
    assert.deepEqual(key(first), key(second))
    assert.notDeepEqual(key(first), key(simulateTraffic(land, 27)))
    assert.equal(new Set(first.cars.map(c => c.dir)).size, 2)
    assert.ok(first.cars.every(c => Math.hypot(c.x - p.x, c.z - p.z) > 18))
    assert.ok(first.cars.some(c => c.z < p.z && Math.hypot(c.x - p.x, c.z - p.z) < 42))
    first.tick(p, 0)
    assert.deepEqual(key(first), key(second))
    first.tick(p, .16)
    assert.notDeepEqual(key(first), key(second))
  })

  test(name + '车辆遇骑手减速靠边，沿闭合道路运行，无跳变', () => {
    const land = new Land(map, 302)
    const p = startFor(land)
    const traffic = simulateTraffic(land, 302)
    let yielded = false
    for (let i = 0; i < 800; i++) {
      const was = key(traffic)
      traffic.tick(p, .1)
      for (const [j, c] of traffic.cars.entries()) {
        assert.ok(land.distance(c.x, c.z) < 4.3)
        assert.ok(Math.hypot(was[j][0] - c.x, was[j][1] - c.z) < 2.5)
        if (Math.hypot(c.x - p.x, c.z - p.z) < 10 && c.speed < 4 && Math.abs(c.lane - 1.86) > .3) yielded = true
      }
    }
    assert.ok(yielded)
  })
}
