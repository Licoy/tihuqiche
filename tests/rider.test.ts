import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createDynamics } from '../src/rider/physics.ts'
import type { Ground, Input } from '../src/rider/types.ts'

const flat = (): Ground => ({ height: 0, surface: 'road', blocked: false })
const drive: Input = {
  pedal: 1, steer: 0, brake: 0, sprint: false, jump: false, glide: false,
  wingBrake: false, wheelie: false, trick: false, tuck: false,
}
const spawn = { x: 0, z: 0, yaw: 0 }

function rider(sample: (x: number, z: number) => Ground = flat) {
  return createDynamics({
    world: { spawn, radius: 540, sample },
    outfit: { bike: 0, tires: 0, color: '#e23916', helmet: 0, glasses: 0, jersey: 0, pack: 0, light: 0 },
    weather: 'clear', seed: 2026, map: 0,
  })
}

test('两轮采样坡度，停车防溜，东侧完整路网不受场景显示半径限制', async t => {
  const bike = await rider((x, z) => ({ ...flat(), height: 8 + z * .16 }))
  t.after(() => bike.dispose())
  bike.reset({ x: 622, z: -360, yaw: 0 })
  bike.step(1, { ...drive, pedal: 0 })
  const s = bike.state
  assert.equal(s.speed, 0)
  assert.equal(s.distance, 0)
  assert.ok(Math.abs(s.grade + .16) < 1e-5)
  bike.step(2, drive)
  assert.ok(s.z < -368 && s.speed > 9)
  assert.ok(s.frontContact && s.rearContact && !s.crashed)
  assert.ok(Math.abs(s.y - (8 + .16 * s.z)) < 1e-4)
})

test('转向、冲刺、翘头、翼刹及补充体力', async t => {
  const bike = await rider()
  t.after(() => bike.dispose())
  const s = bike.state
  bike.step(2, { ...drive, sprint: true })
  assert.ok(s.stamina < .9 && s.speed > 9)
  bike.step(.6, { ...drive, steer: 1, wheelie: true })
  assert.ok(s.x < 0 && s.yaw > 0 && s.lean > 0)
  assert.ok(s.wheelie > .5 && s.rearContact && !s.frontContact)
  bike.step(2, { ...drive, pedal: 0, brake: 1, wingBrake: true })
  assert.ok(s.speed < .1 && s.stamina > .95)
})

test('跳起后展翅减缓下降，空中完整旋转后平稳着陆', async t => {
  const bike = await rider()
  t.after(() => bike.dispose())
  const jump = { ...drive, jump: true, trick: true }
  bike.step(3, drive)
  bike.step(.75, jump)
  const altitude = bike.state.altitude
  assert.equal(bike.state.tricks, 1)
  bike.step(.4, jump)
  assert.ok(!bike.state.airborne && !bike.state.crashed)
  bike.reset(spawn)
  bike.step(3, drive)
  bike.step(.75, { ...jump, glide: true })
  assert.ok(bike.state.gliding && bike.state.altitude > altitude + .45)
  bike.step(2, drive)
  assert.ok(!bike.state.airborne && !bike.state.crashed)
})

test('撞击后回到最近安全位置，距离不累加回退路段', async t => {
  const bike = await rider((x, z) => ({ ...flat(), blocked: z < -8 }))
  t.after(() => bike.dispose())
  bike.step(2, drive)
  assert.ok(bike.state.crashed)
  const previous = bike.state.distance
  bike.step(2, { ...drive, pedal: 0 })
  assert.ok(!bike.state.crashed && bike.state.z > -5)
  assert.equal(bike.state.distance, previous)
})

test('刚创建车辆的首帧即可起跳，长按不会重复起跳', async t => {
  const bike = await rider()
  t.after(() => bike.dispose())
  const input = { ...drive, jump: true, pedal: 0 }
  bike.step(.18, input)
  assert.ok(bike.state.airborne && bike.state.altitude > .48)
  bike.step(1, input)
  assert.ok(!bike.state.airborne && bike.state.frontContact && bike.state.rearContact)
})

test('货重影响起步，尾流降低风阻，冰面雪钉胎改善抓地力', async t => {
  const bike = await rider()
  const ice = await rider(() => ({ ...flat(), surface: 'ice' }))
  t.after(() => { bike.dispose(); ice.dispose() })
  bike.step(2, drive)
  const unloaded = bike.state.speed
  bike.reset(spawn)
  bike.step(2, { ...drive, cargo: 12 })
  assert.ok(bike.state.speed < unloaded)
  bike.reset(spawn)
  bike.step(2, { ...drive, draft: 1 })
  assert.ok(bike.state.speed > unloaded)
  ice.step(2, drive)
  const slippery = ice.state.speed
  ice.reset(spawn)
  ice.setOutfit({ bike: 0, tires: 3, color: '#e23916', helmet: 0, glasses: 0, jersey: 0, pack: 0, light: 0 })
  ice.step(2, drive)
  assert.ok(ice.state.speed > slippery && ice.state.speed < unloaded)
})

test('雨天弯道出现侧滑，急转持续时失去平衡', async t => {
  const bike = await rider()
  t.after(() => bike.dispose())
  bike.setWeather('rain')
  bike.step(8, drive)
  bike.step(.85, { ...drive, steer: 1 })
  assert.ok(Math.abs(bike.state.slip) > .2 && !bike.state.crashed)
  bike.step(3, { ...drive, steer: 1 })
  assert.ok(bike.state.crashed)
})
