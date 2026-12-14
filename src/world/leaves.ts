import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { paint } from './models.ts'
import type { Context } from './shared.ts'

export type Species = 'palm' | 'pine' | 'sakura' | 'meadow'

function frond(pen: CanvasRenderingContext2D, random: () => number) {
  pen.lineWidth = 9
  pen.strokeStyle = '#909537'
  pen.beginPath()
  pen.moveTo(256, 512)
  pen.lineTo(256, 8)
  pen.stroke()
  for (const dir of [-1, 1]) {
    for (let i = 0; i < 96; i++) {
      const t = (i + random()) / 96, y = 494 - t * 458
      const x = 256 + dir * (135 + random() * 110) * Math.sin(.47 + t * 2.71)
      const reach = 39 + 58 * (1 - t) + random() * 12
      const shade = 23 + random() * 14 + 8 * t
      pen.fillStyle = 'hsl(' + (73 + random() * 23) + ',56%,' + shade + '%)'
      pen.beginPath()
      pen.moveTo(256, y)
      pen.quadraticCurveTo((x + 256) / 2, y - reach * .79, x, y - reach)
      pen.quadraticCurveTo((x + 256) / 2, y - reach * .62 + 8, 256, y + 9)
      pen.fill()
    }
  }
}

function twig(pen: CanvasRenderingContext2D, random: () => number, species: Species) {
  const blossom = species === 'sakura', grass = species === 'meadow'
  for (let i = 0; i < (grass ? 95 : blossom ? 128 : 64); i++) {
    const y = 18 + random() * 437
    const width = Math.sin(y / 510 * Math.PI) * 156 + 46
    const x = 256 + (random() * 2 - 1) * width, root = grass ? 220 + random() * 72 : 256
    pen.beginPath()
    pen.moveTo(root, 517)
    pen.quadraticCurveTo(.87 * root + .13 * x, y + 32, x, y)
    pen.quadraticCurveTo(.91 * root + .09 * x, y + 48, root + 12, 517)
    pen.fillStyle = grass ? 'hsl(' + (54 + random() * 41) + ',52%,' + (16 + random() * 25) + '%)' : '#394225'
    pen.fill()
    const amount = grass ? Number(i % 6 === 0) : 11
    for (let j = 0; j < amount; j++) {
      const h = random(), r = random() * 45
      pen.fillStyle = blossom
        ? 'hsl(' + (335 + 26 * h) + ',75%,' + (60 + random() * 36) + '%)'
        : grass ? ['#ffcc42', '#fffdf0', '#f28137'][i % 5 % 3] : 'hsl(123,36%,' + (24 + random() * 28) + '%)'
      pen.beginPath()
      pen.ellipse(x + r * Math.cos(h * 6.28), y + r * Math.sin(h * 6.28),
        blossom ? 9 : 5, blossom ? 9 : grass ? 7 : 18, h * 6.28, 0, Math.PI * 2)
      pen.fill()
    }
  }
}

export function foliage(ctx: Context, species: Species) {
  const { pen, texture } = paint(ctx, 512, 512)
  if (species === 'palm') frond(pen, ctx.random)
  else twig(pen, ctx.random, species)
  const material = new T.MeshLambertMaterial({
    map: texture, side: T.DoubleSide, alphaTest: .39, emissive: species === 'sakura' ? 0x531823 : 0x0d1404,
  })
  const wind = { value: 0 }
  material.onBeforeCompile = shader => {
    shader.uniforms.windTime = wind
    shader.vertexShader = 'uniform float windTime;\n' + shader.vertexShader
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        transformed.x += .093 * uv.y * sin(windTime + position.z * .8 + instanceMatrix[3].x);
        transformed.z += .063 * uv.y * cos(windTime * 1.4 + instanceMatrix[3].z * .65);`)
  }
  ctx.animate.push(time => { wind.value = time * (ctx.weather === 'rain' ? 3.8 : 1.52) })
  return material
}

export function trunk(species: Species, low = false) {
  const palm = species === 'palm'
  const shape = new T.CylinderGeometry(.13, .315, palm ? 7.24 : 6, low ? 5 : 9, low ? 2 : 8, true)
  const pos = shape.getAttribute('position'), uv = shape.getAttribute('uv')
  for (let i = 0; i < pos.count; i++) {
    const t = uv.getY(i)
    const bend = palm ? .83 * t ** 1.41 + .16 * Math.sin(Math.PI * 1.4 * t) : .03 * Math.sin(9 * t)
    pos.setXYZ(i, pos.getX(i) + bend, pos.getY(i) + (palm ? 3.38 : 2.85), pos.getZ(i))
    uv.setY(i, t * 3.85)
  }
  shape.computeVertexNormals()
  return shape
}

function palmLeaf(i: number, low: boolean) {
  const geo = new T.PlaneGeometry(1, 1, low ? 1 : 2, low ? 3 : 6)
  const pos = geo.getAttribute('position')
  const spread = Math.sin(i * 2.71) * .23
  const length = i > 14 ? 1.83 : 2.96 + .46 * Math.cos(i * 1.45)
  for (let j = 0; j < pos.count; j++) {
    const t = pos.getY(j) + .5, w = pos.getX(j)
    const droop = t * t * (2.9 + spread) + .67 * Math.abs(w) * t
    pos.setXYZ(j, w * (1.45 + spread), (1.29 + .196 * i) * t - droop, t * length)
  }
  geo.rotateY(i * 2.4)
  geo.translate(.68, 6.92, 0)
  return geo
}

function sideBranch(i: number, pine: boolean, low: boolean) {
  const t = i / 46, a = i * 2.4
  const size = pine ? (2.85 * (1 - t) + .58) * (.93 + .22 * Math.sin(i * 6.02)) : 3.18 + .81 * Math.sin(i)
  const geo = new T.PlaneGeometry(size * (pine && !low ? .64 : 1), size, low ? 1 : 2, low ? 1 : 2)
  const pos = geo.getAttribute('position')
  for (let j = 0; j < pos.count; j++) {
    const u = pos.getX(j) / size, v = pos.getY(j) / size + .5
    pos.setXYZ(j, u * size, v * size, (Math.abs(u) * .55 + .26 * Math.sin(v * Math.PI)) * size)
  }
  if (pine) {
    geo.rotateY(Math.sin(i * .83) * .58)
    geo.rotateX(2.07 - .88 * t + .33 * Math.sin(i * 1.94))
    geo.translate(0, 1.65 + t * 7.61, 0)
  } else {
    geo.rotateX(.13 + t * 1.45)
    geo.translate(0, 3.21 + 1.58 * Math.cos(i * 1.75), .34 + .75 * t)
  }
  geo.rotateY(a)
  return geo
}

export function canopy(species: Species, low = false) {
  const leaves: T.BufferGeometry[] = []
  const count = species === 'palm' ? 18 : species === 'meadow' ? 3 : species === 'pine' ? 47 : 29
  for (let i = 0; i < count; i += low ? 2 : 1) {
    if (species === 'palm') leaves.push(palmLeaf(i, low))
    else if (species === 'meadow') leaves.push(new T.PlaneGeometry(1.35, .76)
      .translate(0, .35, 0).rotateX(i * .15).rotateY(i * 1.048))
    else leaves.push(sideBranch(i, species === 'pine', low))
  }
  const combined = mergeGeometries(leaves)
  combined.computeVertexNormals()
  return combined
}
