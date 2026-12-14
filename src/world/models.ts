import * as T from 'three'
import type { Context } from './shared.ts'

export type Tuple = [number, number, number]
type Transform = { size?: Tuple, yaw?: number, rotation?: T.Quaternion, tint?: number }

export class Instances {
  private matrices: T.Matrix4[] = []
  private colors: T.Color[] = []
  private shape: T.BufferGeometry
  private material: T.Material

  constructor(shape: T.BufferGeometry, material: T.Material) {
    this.shape = shape
    this.material = material
  }

  add(at: Tuple, { size = [1, 1, 1], yaw = 0, rotation, tint = 0xffffff }: Transform = {}) {
    const turn = rotation ?? new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), yaw)
    this.matrices.push(new T.Matrix4().compose(new T.Vector3(...at), turn, new T.Vector3(...size)))
    this.colors.push(new T.Color(tint))
  }

  chunks(ctx: Context, range: number, low?: T.BufferGeometry) {
    const groups = new Map<number, Instances>()
    this.matrices.forEach((m, i) => {
      const key = Math.floor(m.elements[12] / 155) * 32 + Math.floor(m.elements[14] / 155)
      if (!groups.has(key)) groups.set(key, new Instances(this.shape, this.material))
      const group = groups.get(key)!
      group.colors.push(this.colors[i])
      group.matrices.push(m)
    })
    const tiles = Array.from(groups.values(), group => {
      const mesh = group.attach(ctx)
      mesh.computeBoundingSphere()
      const reduced = low && mesh.clone()
      if (reduced && low) {
        reduced.geometry = low
        reduced.castShadow = false
        ctx.group.add(reduced)
      }
      return { mesh, reduced }
    })
    const distance = range * [.54, .77, 1, 1.21][ctx.quality]
    ctx.animate.push((_time, camera) => {
      for (const { mesh, reduced } of tiles) {
        const d = mesh.boundingSphere!.distanceToPoint(camera.position)
        const visible = d < distance || camera.position.y > 260
        const distant = d > [34, 57, 91, 128][ctx.quality]
        mesh.visible = visible && (!distant || !reduced)
        mesh.castShadow = d < 56
        if (reduced) reduced.visible = visible && distant
      }
    })
  }

  attach(ctx: Context, shadows = true) {
    const mesh = new T.InstancedMesh(this.shape, this.material, this.matrices.length)
    this.matrices.forEach((m, i) => {
      mesh.setMatrixAt(i, m)
      mesh.setColorAt(i, this.colors[i])
    })
    mesh.castShadow = shadows
    mesh.receiveShadow = true
    ctx.group.add(mesh)
    return mesh
  }
}

export function paint(ctx: Context, width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const pen = canvas.getContext('2d')!
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  texture.anisotropy = [1, 2, 4, 8][ctx.quality]
  ctx.release.push(() => texture.dispose())
  return { pen, texture }
}

export class Architecture {
  private matte = new T.MeshStandardMaterial({ roughness: .73 })
  private steel = new T.MeshStandardMaterial({ roughness: .46, metalness: .51 })
  private light = new T.MeshBasicMaterial({ toneMapped: false })
  box = new Instances(new T.BoxGeometry(), this.matte)
  metal = new Instances(new T.BoxGeometry(), this.steel)
  beacon = new Instances(new T.BoxGeometry(), this.light)
  pipe = new Instances(new T.CylinderGeometry(1, 1, 1, 10), this.steel)
  drum = new Instances(new T.CylinderGeometry(1, 1, 1, 32), this.matte)
  cone = new Instances(new T.CylinderGeometry(.76, 1, 1, 36), this.matte)
  roof = new Instances(new T.ConeGeometry(1, 1, 32), this.matte)
  round = new Instances(new T.SphereGeometry(1, 16, 10), this.matte)

  beam(start: Tuple, end: Tuple, { radius = .045, tint = 0x586673, square = false } = {}) {
    const delta = new T.Vector3(...end).sub(new T.Vector3(...start))
    const halfway = new T.Vector3(...start).addScaledVector(delta, .5)
    const length = delta.length()
    const rotation = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), delta.normalize())
    const target = square ? this.metal : this.pipe
    target.add(halfway.toArray(), { rotation, size: [radius, length, radius], tint })
  }

  attach(ctx: Context) {
    for (const batch of [this.box, this.metal, this.pipe, this.drum, this.cone, this.round, this.roof]) batch.attach(ctx)
    this.beacon.attach(ctx, false)
  }
}
