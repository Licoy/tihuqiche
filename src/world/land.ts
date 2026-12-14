import { CatmullRomCurve3, Vector3 } from 'three'

export type Point = { x: number, z: number }
export type Surface = 'road' | 'grass' | 'sand' | 'snow' | 'ice' | 'water' | 'dirt'
export type Ground = { height: number, surface: Surface, blocked: boolean }

export const spacing = 1.6
export const columns = 520
export const rows = 640
export const west = -128
export const north = -512
export const center = { x: 280, z: 0 }
export const radius = 540
export const spawn = { x: 0, z: 0, yaw: 0 }
export const lightPoint = { x: -85, z: 72 }

export function randomSource(seed: number) {
  let n = seed >>> 0
  return () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296
}

export function smooth(value: number) {
  const x = Math.max(0, Math.min(1, value))
  return x * x * (3 - x * 2)
}

// Interpolate each span separately so junctions retain the exact coordinates from the plan.
function road(points: Point[]) {
  const spline = new CatmullRomCurve3(points.map(p => new Vector3(p.x, 0, p.z)))
  const vertices: Point[] = []
  for (let i = 0; i < points.length - 1; i++) {
    const start = points[i], end = points[i + 1]
    const count = Math.ceil(Math.hypot(end.x - start.x, end.z - start.z) / 3)
    vertices.push(start)
    for (let j = 1; j < count; j++) {
      const { x, z } = spline.getPoint((i + j / count) / (points.length - 1))
      vertices.push({ x, z })
    }
  }
  vertices.push(points[points.length - 1])
  return vertices
}

function plan(map: number) {
  const rand = randomSource((map + 1) * 918347)
  const variance = [38, 29, 42, 4, 42, 26, 29, 34][map]
  const shift = () => (2 * rand() - 1) * variance
  const grid = [-365, -142, 135, 370].map(z => [22, 185, 365, 554].map(x =>
    ({ x: x + shift(), z: z + shift() })))
  const paths: Point[][] = []
  for (let i = 0; i < 4; i++) {
    const line: Point[] = [], cross: Point[] = []
    for (let j = 0; j < 3; j++) {
      const a = grid[j][i], b = grid[j + 1][i], c = grid[i][j], d = grid[i][j + 1]
      line.push(a)
      if (i === 0 && j === 1) {
        line.push({ x: 12, z: -66 }, { x: 0, z: -21 }, spawn, { x: 0, z: 24 }, { x: 13, z: 75 })
      } else {
        line.push({ x: (a.x + b.x) / 2 + shift(), z: (a.z + b.z) / 2 })
      }
      cross.push(c, { x: (c.x + d.x) / 2, z: (c.z + d.z) / 2 + shift() })
    }
    paths.push(road([...line, grid[3][i]]), road([...cross, grid[i][3]]))
  }
  const corner = grid[0][3]
  if (map === 1 || map === 7) {
    paths.push(road([corner, { x: 665, z: -380 }, { x: 668, z: -350 }, { x: 600, z: -323 },
      { x: 605, z: -290 }, { x: 673, z: -273 }, { x: 666, z: -241 }, { x: 598, z: -221 },
      { x: 608, z: -198 }, { x: 664, z: -170 }, { x: 647, z: -138 }, grid[1][3]]))
  } else if (map === 0 || map === 6) {
    paths.push(road([grid[0][0], { x: -47, z: -360 }, { x: -87, z: -300 },
      { x: -75, z: -235 }, { x: -30, z: -206 }, grid[1][0]]))
  } else if (map === 4 || map === 2) {
    paths.push(road([grid[0][1], { x: 237, z: -435 }, { x: 368, z: -464 }, { x: 444, z: -403 },
      corner, { x: 659, z: -274 }, { x: 608, z: -190 }, grid[1][3]]))
  } else {
    paths.push(road([grid[1][2], { x: 397, z: -33 }, { x: 477, z: 46 }, grid[2][3]]))
  }
  paths.push(road([grid[2][1], { x: 248, z: 252 }, grid[3][2]]))
  if (map === 6) {
    paths.push(road([grid[2][0], { x: 118, z: 91 }, { x: 162, z: 53 }, { x: 168, z: 2 },
      { x: 133, z: -64 }, { x: 74, z: -92 }, grid[1][0]]))
    paths.push(road([{ x: 118, z: 91 }, { x: 103, z: 46 }, { x: 77, z: 14 },
      { x: 78, z: -27 }, { x: 108, z: -48 }, { x: 133, z: -64 }]))
  }
  if (map === 7) {
    paths.push(road([grid[2][0], { x: -47, z: 102 }, { x: -59, z: 51 }, { x: -84, z: -62 },
      { x: -56, z: -112 }, grid[1][0]]))
  }
  return paths
}

export function startFor(land: Land) {
  if (land.map === 0) return spawn
  // Return a road vertex and the tangent toward the next landmark.
  const [route, px, pz, dir] = [
    [0, 0, 0, -1], [8, 661, -239, 1], [2, 188, 41, -1], [2, 182, 63, -1],
    [0, 0, 11, -1], [0, 1, 13, -1], [11, 99, 41, 1], [10, -59, 51, 1],
  ][land.map]
  const path = land.paths[route]
  const dist = (p: Point) => Math.hypot(p.x - px, p.z - pz)
  const p = path.reduce((a, b) => dist(a) < dist(b) ? a : b)
  const q = path[path.indexOf(p) + dir]
  return { ...p, yaw: Math.atan2(p.x - q.x, p.z - q.z) }
}

class RoadField {
  readonly data = new Float32Array((columns + 1) * (rows + 1) * 3)

  constructor(paths: Point[][]) {
    for (let i = 2; i < this.data.length; i += 3) this.data[i] = 576
    for (const path of paths) {
      for (let i = 1; i < path.length; i++) this.raster(path[i - 1], path[i])
    }
    for (let i = 2; i < this.data.length; i += 3) this.data[i] = Math.sqrt(this.data[i])
  }

  private raster(a: Point, b: Point) {
    const x0 = Math.floor((a.x - west) / spacing), z0 = Math.floor((a.z - north) / spacing)
    const dx = b.x - a.x, dz = b.z - a.z, inv = 1 / (dx * dx + dz * dz)
    for (let j = z0 - 18; j <= z0 + 18; j++) {
      const rz = north + j * spacing - a.z
      for (let i = x0 - 18; i <= x0 + 18; i++) {
        const rx = west + i * spacing - a.x
        const t = Math.max(0, Math.min(1, (dx * rx + dz * rz) * inv))
        const x = rx - t * dx, z = rz - t * dz
        const k = (j * (columns + 1) + i) * 3, dsq = x * x + z * z
        if (dsq < this.data[k + 2]) {
          this.data[k] = x
          this.data[k + 1] = z
          this.data[k + 2] = dsq
        }
      }
    }
  }
}

function elevations(map: number, seed: number) {
  const roll = [0.83, 1, 0.93, 0.33, 0.98, 0.71, 0.72, 0.94][map]
  const phase = ((seed % 53) + map) * 0.09
  const { sin, cos, max, abs } = Math
  return (x: number, z: number, distance: number) => {
    const coast = x + [17, 26, 55, 16, 200, 21, 17, 38][map] + 3 * sin(z * 0.072) + 6 * sin(z * 0.026)
      + (map === 2 ? 25 * sin(z * .042) : 0)
    const shore = smooth((coast + 4) / 17)
    const island = 1 - smooth((Math.hypot(x - lightPoint.x, z - lightPoint.z) - 7) / 16)
    const ocean = -2.6 + 0.108 * Math.min(7, coast) + 0.6 * sin(x * 0.2) + cos(z * 0.23) * 0.36
    const hill = max(0, x) * [0.044, 0.108, 0.058, 0.014, 0.074, 0.046, 0.02, 0.081][map]
    const rise = 3.1 * sin(z * 0.021) + 1.3 * sin(z * 0.051) + 2.9 * sin(x * 0.015 + z * 0.002)
    const off = smooth((distance - 6.5) / (map === 6 || map === 7 ? 4 : 7))
    const rock = sin(x * 0.064 + phase) * sin(z * 0.048) + 0.32 * sin((x + z) * 0.14)
    const ridge = abs(sin(x * 0.033 + 0.85 * cos(z * 0.031))) * abs(cos(z * 0.022))
    const bluff = [16, 34, 21, 0, 37, 14, 17, 26][map] * smooth((abs(x) - 8) / 55)
    const relief = (map === 4 ? smooth((ridge - 0.36) * 4) : ridge * ridge) * bluff
    const edge = smooth((max(x - 640, abs(z) - 458)) / 54)
    const grade = map === 0 ? .36 + .64 * smooth(abs(z) / 32) : (map === 6 ? .41 : 1)
    const basin = map === 6 ? Math.hypot(x - 94, z + 6) : 0
    const lake = map === 6 ? 1 - smooth((basin - 57) / 23) : 0
    const polar = map === 7 ? 4.65 * smooth(-x / 65) : 0
    const ground = max(1.46, 8 + roll * rise * grade + hill - polar - (map === 6 ? 6.7 * (1 - smooth(basin / 117)) : 0))
    const h = ground + off * (rock * (map === 3 ? .18 : 1.3) + smooth((distance - 5) / 19) *
      (relief * (1 - lake) + edge * 35 * roll) - lake * (ground + 4))
    const beach = ocean * (1 - shore) + h * shore
    return max(beach + (h - beach) * (1 - off), ocean + island * (5.8 - ocean + rock))
  }
}

type Obstacle = { x: number, z: number, width: number, depth: number, cos: number, sin: number }
function key(x: number, z: number) { return Math.floor(x / 8) + Math.floor(z / 8) * 256 }

export class Land {
  readonly map: number
  readonly paths: Point[][]
  readonly field: Float32Array
  readonly heights = new Float32Array((columns + 1) * (rows + 1))
  private obstacles = new Map<number, Obstacle[]>()

  constructor(map: number, seed: number) {
    this.map = map
    this.paths = plan(map)
    this.field = new RoadField(this.paths).data
    const height = elevations(map, seed)
    let i = 0
    for (let z = 0; z <= rows; z++) {
      for (let x = 0; x <= columns; x++, i++) {
        this.heights[i] = height(west + x * spacing, north + z * spacing, this.field[i * 3 + 2])
      }
    }
  }

  block(p: Point, width: number, { depth = width, yaw = 0 } = {}) {
    const obstacle = { ...p, width, depth, sin: Math.sin(yaw), cos: Math.cos(yaw) }
    const size = Math.hypot(width, depth) + 0.3
    for (let z = p.z - size; z <= p.z + size + 8; z += 8) {
      for (let x = p.x - size; x <= p.x + size + 8; x += 8) {
        const id = key(x, z)
        if (!this.obstacles.has(id)) this.obstacles.set(id, [])
        this.obstacles.get(id)!.push(obstacle)
      }
    }
  }

  private occupied(x: number, z: number) {
    const near = this.obstacles.get(key(x, z))
    if (!near) return false
    for (const o of near) {
      const dx = x - o.x, dz = z - o.z
      if (Math.abs(dx * o.cos - dz * o.sin) < o.width + 0.24 &&
          Math.abs(dx * o.sin + dz * o.cos) < o.depth + 0.24) return true
    }
    return false
  }

  // Same diagonal as the rendered tiles, including at the seam between two tiles.
  private interpolate(x: number, z: number, road: boolean) {
    const u = Math.min(columns, Math.max(0, (x - west) / spacing))
    const v = Math.min(rows, Math.max(0, (z - north) / spacing))
    const i = Math.min(columns - 1, Math.floor(u)), j = Math.min(rows - 1, Math.floor(v))
    const source = road ? this.field : this.heights, step = road ? 3 : 1
    let at = (j * (columns + 1) + i) * step + step - 1
    let dx = u - i, dz = v - j, dir = step
    if (dx + dz > 1) {
      at += (columns + 2) * step
      dx = 1 - dx
      dz = 1 - dz
      dir = -step
    }
    return source[at] * (1 - dx - dz) + source[at + dir] * dx + source[at + dir * (columns + 1)] * dz
  }

  height(x: number, z: number) { return this.interpolate(x, z, false) }
  distance(x: number, z: number) { return this.interpolate(x, z, true) }

  sample(x: number, z: number): Ground {
    const ground = this.height(x, z), frozen = this.map === 7 && ground <= 0
    const height = frozen ? 0 : ground
    const outside = x < west + 3 || x > west + columns * spacing - 3 || Math.abs(z) > -north - 3
    const blocked = outside || height < -0.5 || this.occupied(x, z)
    let surface: Surface
    if (frozen) surface = 'ice'
    else if (height <= 0) surface = 'water'
    else if (this.distance(x, z) < 4.3) surface = 'road'
    else if (this.map === 7 || this.map === 1 && height > 38) surface = 'snow'
    else if (height < 3 || this.map === 4) surface = 'sand'
    else if (this.map === 3) surface = 'dirt'
    else surface = 'grass'
    return { height, surface, blocked }
  }
}
