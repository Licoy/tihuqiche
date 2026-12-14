import { createView } from './camera.ts'
import { effects } from './spray.ts'
import { model } from './model.ts'
import { createDynamics } from './physics.ts'
import type { Rider, RiderOptions } from './types.ts'

export { createBot } from './model.ts'
export { createSound } from './sound.ts'
export type * from './types.ts'

export async function createRider(options: RiderOptions): Promise<Rider> {
  const motion = await createDynamics(options)
  const fx = effects(options)
  let figure = model(options.scene, options.outfit)
  let weather = options.weather
  figure.weather(weather === 'rain')
  const camera = createView(options.world, motion.state, () => figure.head)
  figure.pose(motion.state, 0)
  fx.pose(motion.state, 0)
  return {
    ...motion,
    pose(dt) {
      figure.pose(motion.state, dt)
      fx.pose(motion.state, dt)
    },
    setWeather(next) {
      weather = next
      motion.setWeather(next)
      fx.setWeather(next)
      figure.weather(next === 'rain')
    },
    view(cam, options, dt) { camera(cam, options, dt) },
    reset(p) {
      motion.reset(p)
      figure.pose(motion.state, 0)
      camera.reset()
    },
    setOutfit(next) {
      figure.dispose()
      motion.setOutfit(next)
      fx.setOutfit(next)
      figure = model(options.scene, next)
      figure.weather(weather === 'rain')
      figure.pose(motion.state, 0)
    },
    dispose() {
      figure.dispose()
      motion.dispose()
      fx.dispose()
    },
  }
}
