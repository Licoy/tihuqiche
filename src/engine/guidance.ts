import {
  BoxGeometry, CanvasTexture, DoubleSide, Group, InstancedMesh, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, Object3D, PlaneGeometry, Shape, ShapeGeometry, SRGBColorSpace,
} from 'three'
import { atDistance, type Step } from '../game/route.ts'
import type { Ride } from '../game/run.ts'
import type { World } from '../world/shared.ts'
import { t } from '../state.ts'

function banner() {
  const panel = document.createElement('canvas')
  panel.width = 1024
  panel.height = 96
  const ctx = panel.getContext('2d')!
  const texture = new CanvasTexture(panel)
  texture.colorSpace = SRGBColorSpace
  const material = new MeshBasicMaterial({ map: texture, side: DoubleSide, toneMapped: false })
  const geometry = new PlaneGeometry(8.42, .78)
  const mesh = new Mesh(geometry, material)
  mesh.position.y = 4.25
  const draw = (text: string) => {
    ctx.fillStyle = '#0c2330'
    ctx.fillRect(0,0,1024,96)
    ctx.fillStyle = '#deff45'
    for (let x = 0; x < 42; x++) {
      if (x > 8 && x < 33) continue
      for (let y = x % 2; y < 4; y += 2) ctx.fillRect(8 + 24*x, 24*y, 24, 24)
    }
    ctx.font = '900 italic 60px system-ui'
    ctx.textAlign = 'center'
    ctx.fillText(text, 512, 69, 540)
    texture.needsUpdate = true
  }
  return { mesh, draw, dispose() { texture.dispose(); material.dispose(); geometry.dispose() } }
}

function gate() {
  const root = new Group()
  const sign = banner()
  const pole = new BoxGeometry(.22, 5.2, .28)
  const band = new BoxGeometry(.24, .45, .3)
  const ink = new MeshStandardMaterial({ color:0x0e2b3c, metalness:.25, roughness:.58 })
  const lime = new MeshBasicMaterial({ color:0xdeff45, toneMapped:false })
  for (const x of [-4.18, 4.18]) {
    const upright = new Mesh(pole, ink)
    upright.position.set(x, 2.06, 0)
    root.add(upright)
    for (const h of [1.1, 3.2]) {
      const strip = new Mesh(band, lime)
      strip.position.set(x, h, 0)
      root.add(strip)
    }
  }
  root.add(sign.mesh)
  let current: Step | undefined, lap = 0
  function move(run: Ride) {
    if (run.target === current && lap === run.lap) return
    current = run.target
    lap = run.lap
    const p = atDistance(run.course, current.d)
    root.position.set(p.x, p.y, p.z)
    root.rotation.y = p.yaw
    const last = current.d === run.course.length
    const label = run.setup.mode === 3 ? t('派送点 ', 'DELIVERY ') + (run.count + 1)
      : last ? (lap === run.laps ? t('终点', 'FINISH') : t('圈次 ', 'LAP ') + lap)
      : t('途经点 ', 'CHECKPOINT ') + (run.count + 1)
    sign.draw(label)
  }
  return {
    root, move,
    dispose() { sign.dispose(); pole.dispose(); band.dispose(); ink.dispose(); lime.dispose() },
  }
}

export function guidance(world: World) {
  const group = new Group()
  const marker = gate()
  const shape = new Shape()
  shape.moveTo(0, .52)
  shape.lineTo(-.64, -.05)
  shape.lineTo(-.64, -.4)
  shape.lineTo(0, .07)
  shape.lineTo(.64, -.4)
  shape.lineTo(.64, -.05)
  const geometry = new ShapeGeometry(shape).rotateX(-Math.PI / 2)
  const material = new MeshBasicMaterial({
    color:0xdeff45, side:DoubleSide, transparent:true, opacity:.84, depthWrite:false, toneMapped:false,
  })
  const arrows = new InstancedMesh(geometry, material, 12)
  arrows.frustumCulled = false
  group.add(marker.root, arrows)
  const temp = new Object3D()
  let previous = -1, target: Step | undefined
  function update(run: Ride, show: boolean) {
    group.visible = show && !!run.target
    if (!group.visible) return
    marker.move(run)
    const begin = Math.ceil((run.progress + 4) / 7) * 7
    if (begin === previous && target === run.target) return
    target = run.target
    previous = begin
    arrows.count = 0
    for (let d = begin; d < run.target.d && arrows.count < 12; d += 7) {
      const p = atDistance(run.course, d)
      temp.position.set(p.x, world.sample(p.x, p.z).height + .085, p.z)
      temp.rotation.set(p.pitch, p.yaw, 0, 'YXZ')
      temp.updateMatrix()
      arrows.setMatrixAt(arrows.count++, temp.matrix)
    }
    arrows.instanceMatrix.needsUpdate = true
  }
  return {
    group, update,
    dispose() {
      group.removeFromParent()
      marker.dispose()
      geometry.dispose()
      material.dispose()
      arrows.dispose()
    },
  }
}
