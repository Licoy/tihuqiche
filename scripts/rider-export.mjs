import { mkdir, writeFile } from 'node:fs/promises'
import { AnimationClip, QuaternionKeyframeTrack, VectorKeyframeTrack } from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { pelican } from '../src/rider/model.ts'

// GLTFExporter uses the browser FileReader interface for its two binary chunks.
globalThis.FileReader = class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer()
    this.onloadend()
  }
}

const outfit = { bike: 0, color: '#e23916', helmet: 0, glasses: 0, jersey: 0, pack: 0, tires: 0, light: 0 }
const bird = pelican(outfit, false)
const rest = { x: 0, y: 0, z: 0, yaw: 0, speed: 0 }
const properties = new Map()
let index = 0
bird.skin.traverse(node => {
  if (!node.isGroup && !node.isBone) return
  if (!node.name) node.name = 'Pivot_' + ++index
  for (const key of ['position', 'quaternion', 'scale']) {
    properties.set(node.name + '.' + key, node[key])
  }
})

function cycle(name, speed, gliding) {
  const times = Array.from({ length: 61 }, (_, i) => i / 30)
  const values = new Map([...properties.keys()].map(k => [k, []]))
  for (const t of times) {
    bird.pose(t, 1.96 + t * Math.PI * speed, { ...rest, speed, gliding }, 1)
    for (const [k, v] of properties) values.get(k).push(...v.toArray())
  }
  const tracks = []
  for (const [k, data] of values) {
    const size = k.endsWith('quaternion') ? 4 : 3
    if (data.every((x, i) => x === data[i % size])) continue
    const Track = size === 4 ? QuaternionKeyframeTrack : VectorKeyframeTrack
    for (let frame = 55; frame <= 60; frame++) {
      const t = (frame - 54) / 6
      for (let i = 0; i < size; i++) {
        const at = frame * size + i
        data[at] += (data[i] - data[at]) * t
      }
      if (size === 4) {
        const norm = Math.hypot(...data.slice(frame * 4, frame * 4 + 4))
        for (let i = 0; i < 4; i++) data[frame * 4 + i] /= norm
      }
    }
    tracks.push(new Track(k, times, data))
  }
  return new AnimationClip(name, 2, tracks)
}

const animations = [cycle('Breathe', 0, false), cycle('Pedal', 3, false), cycle('Soar', 2, true)]
bird.pose(0, 1.96, rest, 4)
bird.skin.updateMatrixWorld(true)
const bytes = await new GLTFExporter().parseAsync(bird.skin, { binary: true, animations })
const original = await new GLTFLoader().parseAsync(bytes, '')
const mesh = original.scene.getObjectByName('Pelecanus')
if (!mesh?.isSkinnedMesh || original.animations.length !== 3 || mesh.skeleton.bones.length !== 7) {
  throw Error('鹈鹕骨骼或动画导出不完整')
}
const folder = new URL('../art/rider/', import.meta.url)
await mkdir(folder, { recursive: true })
await writeFile(new URL('pelican.glb', folder), new Uint8Array(bytes))
console.log(mesh.name, mesh.skeleton.bones.map(b => b.name), original.animations.map(a => a.name), bytes.byteLength)
