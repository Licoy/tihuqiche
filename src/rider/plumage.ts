import {
  Bone, BufferGeometry, Color, Float32BufferAttribute, Group, MeshStandardMaterial, Skeleton,
  SkinnedMesh, Uint16BufferAttribute,
} from 'three'
import { finish } from './finish.ts'
import { clamp } from './dynamics.ts'
import { egg, joint, loft, Sculpt, sides, tau, type P } from './sculpt.ts'
import type { Outfit } from './types.ts'

// Each row follows the nape/back and throat/breast separately. The changing
// angle between these contours forms the compressed S profile of the neck.
const contours = [
  [1.32, .744, 1.314, .744, 0],
  [1.422, .542, 1.193, .542, .139],
  [1.505, .306, 1.024, .317, .246],
  [1.543, .114, .979, .095, .274],
  [1.55, .013, 1.051, -.171, .261],
  [1.557, -.051, 1.255, -.35, .218],
  [1.592, -.082, 1.447, -.387, .151],
  [1.68, -.082, 1.62, -.337, .123],
  [1.794, -.111, 1.714, -.353, .116],
  [1.914, -.16, 1.774, -.47, .146],
  [2.019, -.202, 1.802, -.599, .191],
  [2.101, -.286, 1.925, -.671, .193],
  [2.152, -.407, 2.062, -.63, .143],
  [2.158, -.478, 2.132, -.557, .062],
  [2.153, -.518, 2.153, -.52, 0],
]

function section(t: number) {
  const i = Math.floor(t), f = t - i, end = contours.length - 1
  const p = contours[Math.max(0, i - 1)], a = contours[i]
  const b = contours[Math.min(end, i + 1)], q = contours[Math.min(end, i + 2)]
  return a.map((v, k) => {
    const l = (b[k] - p[k]) / 2, r = (q[k] - v) / 2, d = b[k] - v
    return v + f * (l + f * (3 * d - 2 * l - r + f * (l + r - 2 * d)))
  })
}

function contourSkin(low: boolean) {
  const geo = new BufferGeometry()
  const pos: number[] = [], color: number[] = [], indices: number[] = []
  const skin: number[] = [], weights: number[] = [], uv: number[] = []
  const rings = low ? 2 : 5, sides = low ? 14 : 42
  for (let i = 0; i <= rings * (contours.length - 1); i++) {
    const t = i / rings
    const [back, spine, front, chest, width] = section(t)
    for (let j = 0; j < sides; j++) {
      const a = j * tau / sides, mix = .5 + Math.sin(a) * .5
      const x = width * Math.cos(a), y = front + (back - front) * mix, z = chest + (spine - chest) * mix
      pos.push(x, y, z)
      uv.push(j * 24 / sides, t * 1.56)
      const tint = new Color(0xb9c3cf).lerp(new Color(0xfffcf2), clamp((y - .98) * 2 + .18))
      tint.lerp(new Color(0xead8b2), clamp((y - 2) * 2.9)).toArray(color, color.length)
      const neck = clamp((t - 5.3) / 2.1), head = clamp((t - 7.6) / 2.15)
      skin.push(0, 1, 2, 0)
      weights.push(1 - neck, neck - head, head, 0)
      if (!i) continue
      const k = i * sides + j, next = i * sides + (j + 1) % sides
      indices.push(k - sides, k, next - sides, next - sides, k, next)
    }
  }
  geo.setAttribute('position', new Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  geo.setAttribute('color', new Float32BufferAttribute(color, 3))
  geo.setAttribute('skinIndex', new Uint16BufferAttribute(skin, 4))
  geo.setAttribute('skinWeight', new Float32BufferAttribute(weights, 4))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

function bone(parent: Bone | SkinnedMesh, name: string, p: P) {
  const b = new Bone()
  b.name = name
  b.position.set(...p)
  parent.add(b)
  return b
}

export function backbone(low: boolean) {
  const skin = new SkinnedMesh(contourSkin(low), new MeshStandardMaterial({ roughness: .8, vertexColors: true }))
  skin.name = 'Pelecanus'
  if (!low) finish(skin.material, 'body')
  skin.castShadow = skin.receiveShadow = !low
  const root = bone(skin, 'breast', [0, 0, 0])
  const neck = bone(root, 'neck', [0, 1.55, -.2])
  const head = bone(neck, 'skull', [0, .397, -.218])
  const wings = sides.map(d => bone(root, d > 0 ? 'wing_R' : 'wing_L', [d * .19, 1.454, -.143]))
  const legs = sides.map(d => bone(root, d > 0 ? 'hip_R' : 'hip_L', [d * .135, 1.115, .092]))
  skin.bind(new Skeleton([root, neck, head, ...wings, ...legs]))
  return { skin, neck, head, wings, legs, root }
}

function quill(size: P, sweep: number, low: boolean) {
  const [thick, width, length] = size
  return loft([
    [0, 0, 0, 0], [.17, 0, .8, .57], [.54, -.18, 1, 1],
    [.84, -.36, .69, .73, sweep * .59], [1, -.65, 0, .02, sweep],
  ], low ? 6 : 12, low ? 1 : 3).scale(thick, width, length)
}

function fans(s: Sculpt, low: boolean) {
  for (let layer = 0; layer < (low ? 2 : 4); layer++) {
    const count = low ? 5 : [9, 10, 11, 12][layer]
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1)
      const h = Math.sin(t * Math.PI)
      const ripple = Math.sin(i * 83.1 + layer * 9.5)
      const length = (.685 + .205 * h - .133 * t + .052 * ripple) * (1 - .142 * layer)
      const pos: P = [.005 + .094 * h + .018 * layer, -.247 + .259 * t, .06 - .051 * layer]
      const feather = quill([.034, low ? .082 : .045, length], -3.1, low)
        .rotateX(.156 - .145 * t + .021 * ripple + .148 * layer * (.5 - t)).translate(...pos)
      const tones = layer === 0 ? [0x121d2b, 0x435064] : layer === 1 ? [0x626e80, 0xe7ebed] : [0xced5db, 0xfffdf5]
      const dye = new Color(tones[0]).lerp(new Color(tones[1]), .21 + .63 * t + .156 * ripple)
      s.add(feather, (x, y, z) => dye.clone().multiplyScalar(.82 + .2 * clamp((z + .06) / length)), 'wing')
    }
  }
}

export function wing(shoulder: Bone, side: number, low: boolean) {
  const socket = new Group()
  shoulder.add(socket)
  socket.scale.x = side
  const primary = joint(socket)
  const feathers = new Sculpt()
  fans(feathers, low)
  feathers.mount(primary, !low)
  const cover = new Sculpt()
  cover.add(loft([
    [-.129, -.059, 0, .01], [-.07, -.069, .076, .105], [.077, -.097, .116, .187],
    [.314, -.129, .093, .163], [.59, -.139, .04, .076], [.722, -.16, .002, .003],
  ], low ? 10 : 24, 3), 0xeeeef0, 'wing')
  if (!low) {
    for (let i = 0; i < 13; i++) {
      const f = i / 12
      const plume = quill([.022, .042, .18 + .069 * Math.sin(Math.PI * f)], -.4, false)
      plume.rotateX(.33).translate(.084 + .058 * Math.sin(f * Math.PI), -.184 + f * .206, -.065 + f * .056)
      cover.add(plume, i % 3 === 0 ? 0xe8eced : 0xfffdf4, 'wing')
    }
  }
  cover.mount(socket, !low)
  return primary
}

export function torso(s: Sculpt, o: Outfit, low: boolean) {
  for (let i = -4; i <= 4; i++) {
    const plume = quill([.024, .053, .447 - Math.abs(i) * .019], 0, low)
    plume.rotateZ(Math.PI / 2).rotateX(-.19 + .017 * i * i).rotateY(i * .046).translate(i * .021, 1.31, .413)
    s.add(plume, i % 2 ? 0xf8f8f2 : 0xdfddda, 'wing')
  }
  if (o.jersey) {
    const shirt = [0, 0x114774, 0xe94e18, 0x147457][o.jersey]
    const fabric = loft([
      [-.351, 1.354, .036, .01], [-.28, 1.333, .193, .185], [-.1, 1.293, .258, .272],
      [.08, 1.267, .285, .303], [.208, 1.269, .284, .292], [.304, 1.269, .252, .258],
    ])
    s.add(fabric, (x, y, z) => new Color(z > .23 && z < .27 ? 0xffefcf : shirt))
  }
  if (o.pack) {
    const color = [0, 0x934626, 0x232e41, 0xffb415][o.pack]
    s.add(egg([0, 1.493, .319], [.203, .163, .264]), color)
    s.add(egg([0, 1.482, .512], [.164, .094, .103]), 0x56372d)
    for (const d of sides) {
      s.add(egg([d * .088, 1.497, .315], [.016, .166, .264]), 0x353335)
      s.add(egg([d * .088, 1.505, .604], [.024, .016, .008]), 0xeeaf52, 'alloy')
    }
  }
}
