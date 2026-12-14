import * as T from 'three'
import { columns, north, rows, spacing, west, type Land } from './land.ts'
import type { Context } from './shared.ts'

const inputs = `
  varying vec3 vTrack;
  varying vec3 vLand;
  varying float vGrade;
`

const surfaces = `
  vec2 p = vLand.xz;
  float roadDistance = vTrack.z;
  float centerDistance = length(vTrack.xy);
  vec2 uvRock = vec2(p.x + p.y * 0.41, p.y - vLand.y) / 8.0;
  if (biome == 1. || biome == 7.) uvRock = vec2(p.x - p.y, vLand.y) / 8.;
  vec3 stone = texture2D(rock, uvRock).rgb;
  vec3 grain = texture2D(aggregate, p * .068).rgb;
  float noise = grain.r - .104;
  float patchTint = texture2D(grass, p * .013).g;
  vec3 base = texture2D(grass, p * .19).rgb * vec3(.64, 1.56, .64) * (.49 + patchTint * 4.);
  vec3 beach = texture2D(sand, p * .18).rgb * vec3(2.5, 2.64, 2.18);
  float exposed = 1. - smoothstep(.56, .88, vGrade + noise * 1.6);
  float shore = 1. - smoothstep(1.4, 4.1, vLand.y + noise * 11.);
  if(biome == 3.) base = grain * vec3(1.,1.15,1.31);
  if(biome == 4.) {
    base = beach * vec3(.71,.34,.22);
    stone *= vec3(1.78,.65,.31);
    shore = 0.;
  }
  float margin = max(p.x - 628.,abs(p.y) - 427.);
  float rimHaze = smoothstep(-34.,129.,margin + 36. * sin(p.x * .054 + p.y * .041) + 71. * noise);
  exposed = max(exposed,.87 * rimHaze);
  vec3 landColor = mix(mix(base, beach, shore), stone * 1.26, exposed);
  if(biome == 1. || biome == 7.) {
    float cover = biome == 1. ? smoothstep(34., 42., vLand.y + 22. * noise) : 1.;
    landColor = mix(landColor, texture2D(snow, p * .21).rgb * 1.55, cover * (1.-.91 * exposed));
  }
  if (biome != 4.) {
    vec3 distant = texture2D(rock, uvRock * .129).rgb * vec3(.32,.65,.82);
    landColor = mix(landColor,distant,.88 * rimHaze);
  }
  vec3 asphalt = texture2D(road, p * .31).rgb * vec3(1.04, 1.18, 1.42);
  float tire = abs(abs(roadDistance - 1.92) - .72);
  asphalt *= .88 + 1.96 * noise + .15 * smoothstep(.0, .34, tire) + .21 * patchTint;
  asphalt *= 1.0 - .41 * wet;
  float width = min(.32, max(.012, fwidth(centerDistance) * .55));
  float mid = 1. - smoothstep(.046 - width, .058 + width, abs(centerDistance - .117));
  float edge = 1. - smoothstep(.07 - width, .076 + width, abs(roadDistance - 3.8));
  float wear = clamp(1.11 + 6. * noise, .36, 1.);
  asphalt = mix(asphalt, vec3(1.,.51,.045), mid * wear);
  asphalt = mix(asphalt, vec3(.74,.78,.76), edge * wear);
  float rim = 1. - smoothstep(4.44, 5.27, roadDistance + 3. * noise);
  float lane = 1. - smoothstep(4.24, 4.38, roadDistance + 1.2 * noise);
  landColor = mix(landColor, mix(beach * .52, stone, .65), rim);
  if(biome == 3.) {
    vec2 paving = abs(fract(p * vec2(.81,1.56)) - .5);
    float joint = smoothstep(.44,.49,max(paving.x,paving.y));
    landColor = mix(landColor, vec3(.23,.25,.29) * (1.-.56*joint), 1.-smoothstep(7.7,8.,roadDistance));
    float led = exp(-12.*abs(roadDistance-4.6)) + .07 * exp(-.72 * abs(roadDistance-4.6));
    vec3 neon = mix(vec3(.048,.91,1.),vec3(.98,.037,.58),.5+.5*sin(p.y*.19));
    float streetView = 1. - smoothstep(30., 145., abs(cameraPosition.y - vLand.y));
    totalEmissiveRadiance += led * neon * mix(.28, 1.8, streetView);
    float pool = smoothstep(.16,.88,sin(.11*p.y + .6*sin(.34*p.x)) * .45 + .5);
    pool *= streetView * (1. - smoothstep(5.5, 9.5, roadDistance));
    totalEmissiveRadiance += (.18+.34*wet) * grain.r * (neon + vec3(.16,.11,.44)) * pool;
  }
  diffuseColor.rgb = mix(landColor, asphalt, lane);
`

const normals = `
  vec2 fine = mix(texture2D(soilN, p * .19).rg, texture2D(rockN, uvRock).rg, exposed);
  vec2 pavement = texture2D(roadN, p * .31).rg;
  vec2 bumps = mix((fine - .5) * .99, (pavement - .5) * .57, lane);
  normal = normalize(normal + mat3(viewMatrix) * vec3(bumps.x, .0, bumps.y));
  roughnessFactor = mix(.94, .81 - wet * .51 + .8 * noise, lane);
`

function material(ctx: Context) {
  const mat = new T.MeshStandardMaterial()
  mat.onBeforeCompile = shader => {
    const { sky, dusk, stars, environment, waves, trunk, ...textures } = ctx.textures
    const names = Object.keys(textures)
    for (const [k, t] of Object.entries(textures)) shader.uniforms[k] = { value: t }
    shader.uniforms.biome = { value: ctx.map }
    shader.uniforms.wet = { value: ctx.weather === 'rain' ? 1 : 0 }
    shader.vertexShader = inputs + 'attribute vec3 track;\n' + shader.vertexShader
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vLand = position; vGrade = normal.y; vTrack = track;`)
    const maps = names.map(k => 'uniform sampler2D ' + k + ';').join('\n')
    shader.fragmentShader = inputs + maps + '\nuniform float biome, wet;\n' + shader.fragmentShader
      .replace('#include <map_fragment>', surfaces)
      .replace('#include <normal_fragment_maps>', normals)
  }
  return mat
}

function tile(land: Land, i: number, j: number) {
  const w = 52, h = 64
  const mesh = new T.PlaneGeometry(w * spacing, h * spacing, w, h)
  const pos = mesh.getAttribute('position'), norm = mesh.getAttribute('normal')
  const track = new Float32Array(pos.count * 3)
  for (let z = j; z <= j + h; z++) {
    for (let x = i; x <= i + w; x++) {
      const k = z * (columns + 1) + x
      const t = (z - j) * (w + 1) + x - i
      const dx = land.heights[k - Number(x > 0)] - land.heights[k + Number(x < columns)]
      const dz = land.heights[k - (columns + 1) * Number(z > 0)] -
        land.heights[k + (columns + 1) * Number(z < rows)]
      const inv = 1 / Math.sqrt(dx * dx + dz * dz + 4 * spacing * spacing)
      norm.setXYZ(t, dx * inv, 2 * spacing * inv, dz * inv)
      pos.setXYZ(t, west + x * spacing, land.heights[k], north + z * spacing)
      track[3 * t] = land.field[3 * k]
      track[3 * t + 1] = land.field[3 * k + 1]
      track[3 * t + 2] = land.field[3 * k + 2]
    }
  }
  mesh.deleteAttribute('uv')
  mesh.setAttribute('track', new T.BufferAttribute(track, 3))
  return mesh
}

function mountains(ctx: Context) {
  const { map, group, textures } = ctx
  const alpine = map === 1 || map === 7
  const ridge = new T.PlaneGeometry(1, 1, 480, 36)
  const pos = ridge.getAttribute('position'), uv = ridge.getAttribute('uv')
  const color = new T.Color(), colors = new Float32Array(pos.count * 3)
  const { sin, cos, abs, pow } = Math
  for (let i = 0; i < pos.count; i++) {
    const a = pos.getX(i) * Math.PI * 2
    const t = 0.5 - pos.getY(i)
    const r = 490 + t * 504 + 16 * sin(a * 12 + t * 3)
    const spike = .46 * abs(sin(a * 5 + t)) + .28 * abs(cos(a * 11)) + .11 * sin(a * 53 + t * 6)
    const high = (alpine ? 316 : 165) * pow(spike + .18, 1.55)
    const sea = (map === 0 || map === 6) ? T.MathUtils.smoothstep(sin(a), -.99, -.4) * .78 + .06 : .46 + .54 * T.MathUtils.smoothstep(sin(a), -.99, -.46)
    const y = sin(t * Math.PI) * (high + 35 * sin(a * 3)) * sea - 16 + ctx.random() * 12
    pos.setXYZ(i, 245 + r * sin(a), y, r * cos(a))
    uv.setXY(i, a * 16, y * .026 + t * 4)
    color.setHex(map === 4 ? 0xf28353 : 0x7dafa5)
    if (y > (alpine ? 78 : 205) + ctx.random() * 32) color.setRGB(3.2, 4.9, 6.8)
    color.toArray(colors, i * 3)
  }
  ridge.computeVertexNormals()
  ridge.setAttribute('color', new T.BufferAttribute(colors, 3))
  group.add(new T.Mesh(ridge, new T.MeshLambertMaterial({
    map: textures.rock, vertexColors: true, side: T.DoubleSide,
  })))
}

// Match the exact boundary samples, then continue with a progressively coarser slope.
function foothills(ctx: Context, ground: T.Material) {
  const edge = [
    [west, north, 0, spacing, rows],
    [west, -north, spacing, 0, columns],
    [west + columns * spacing, -north, 0, -spacing, rows],
    [west + columns * spacing, north, -spacing, 0, columns],
  ]
  for (const [x0, z0, dx, dz, count] of edge) {
    const skirt = new T.PlaneGeometry(1, 1, count, 10)
    const pos = skirt.getAttribute('position'), track = new Float32Array(pos.count * 3)
    for (let i = 0; i < pos.count; i++) {
      const col = i % (count + 1), row = Math.floor(i / (count + 1))
      const x = x0 + dx * col, z = z0 + dz * col, h = ctx.land.height(x, z)
      const spread = row * row * .0067
      const u = x + (x - 288) * spread, v = z * (1 + spread)
      const wave = Math.sin(.042 * u) * Math.cos(.063 * v) + .42 * Math.sin(.083 * (u + v))
      const dry = ctx.map === 4 ? 1 : T.MathUtils.smoothstep(x + wave * 14, -30, 34)
      const height = -18 + (53 + 13 * wave + h * .26) * dry
      pos.setXYZ(i, u, T.MathUtils.lerp(h,height,T.MathUtils.smoothstep(row,0,7)),v)
      track[3 * i + 2] = 24
    }
    skirt.computeVertexNormals()
    skirt.setAttribute('track', new T.BufferAttribute(track, 3))
    ctx.group.add(new T.Mesh(skirt, ground))
  }
}

export function buildLand(ctx: Context) {
  const ground = material(ctx)
  for (let i = 0; i < columns; i += 52) {
    for (let j = 0; j < rows; j += 64) {
      const chunk = new T.Mesh(tile(ctx.land, i, j), ground)
      chunk.receiveShadow = true
      ctx.group.add(chunk)
    }
  }
  foothills(ctx, ground)
  mountains(ctx)
}
