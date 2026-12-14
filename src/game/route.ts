import type { Point, Setup } from './config.ts'
import type { Spawn } from '../rider/types.ts'

export interface Terrain {
  paths: Point[][]
  spawn: Spawn
  sample(x: number, z: number): { height: number; blocked: boolean }
}
type Node = Point & { height: number; edges: Node[] }
export type Step = Point & { y: number; d: number }
export interface Course {
  path: Step[]
  length: number
  stops: Step[]
  spawn: Spawn
  drop: number
}
export const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)
export const yawTo = (a: Point, b: Point) => Math.atan2(a.x - b.x, a.z - b.z)

function network(terrain: Terrain) {
  const index = new Map<string, Node>()
  for (const path of terrain.paths) {
    let last: Node | undefined
    for (const { x, z } of path) {
      const key = x + ',' + z
      const { height, blocked } = terrain.sample(x, z)
      if (blocked) {
        last = undefined
        continue
      }
      const node = index.get(key) ?? { x, z, height, edges: [] as Node[] }
      index.set(key, node)
      if (last && last !== node) {
        last.edges.push(node)
        node.edges.push(last)
      }
      last = node
    }
  }
  if (!index.size) throw Error('Empty road network')
  const first = nearest([...index.values()], terrain.spawn)
  const connected = new Set([first])
  for (const node of connected) for (const neighbor of node.edges) connected.add(neighbor)
  if (connected.size < 2) throw Error('Isolated spawn')
  return [...connected]
}

export function nearest<T extends Point>(points: T[], target: Point) {
  let best = points[0], radius = Infinity
  for (const p of points) {
    const d = dist(p, target)
    if (d < radius) {
      best = p
      radius = d
    }
  }
  return best
}

// Reopening a node permits better paths when the ascent cost or a previous leg changes its weight.
function connect(from: Node, to: Node, used: Set<Node>) {
  const queue = new Set([from])
  const cost = new Map([[from, 0]])
  const parent = new Map<Node, Node>()
  for (const node of queue) {
    queue.delete(node)
    for (const other of node.edges) {
      const length = dist(node, other) * (used.has(other) ? 5 : 1)
      const score = cost.get(node)! + length + Math.max(0, other.height - node.height) * 2
      if (score >= (cost.get(other) ?? Infinity)) continue
      cost.set(other, score)
      parent.set(other, node)
      queue.add(other)
    }
  }
  const leg = []
  for (let cursor = to; cursor !== from; cursor = parent.get(cursor)!) leg.push(cursor)
  return leg.reverse()
}

function pick(nodes: Node[], start: Node, random: () => number) {
  const filtered = nodes.filter(n => dist(n, start) > 160 && dist(n, start) < 340)
  if (filtered.length) return filtered[Math.floor(random() * filtered.length)]
  return nodes.reduce((a, b) => dist(a, start) > dist(b, start) ? a : b)
}

function destinations(nodes: Node[], origin: Point, setup: Setup) {
  let seed = setup.seed ^ Math.imul(setup.route + 7, 0x9e3779b1)
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296)
  const targets = setup.via.map(p => nearest(nodes, p))
  let start = nearest(nodes, setup.start ?? origin)
  let end = setup.finish && nearest(nodes, setup.finish)
  if (setup.mode === 2) {
    const high = [...nodes].sort((a, b) => b.height - a.height)
    if (!setup.start) start = high[Math.floor(random() * high.length * 0.06)]
    if (!end) end = high[high.length - 1 - Math.floor(random() * high.length * 0.08)]
  }
  if (setup.mode === 3) {
    while (targets.length < setup.stops - 1) targets.push(pick(nodes, targets.at(-1) ?? start, random))
  }
  if (setup.mode === 1 && !end && !targets.length) {
    targets.push(pick(nodes, start, random))
    end = start
  }
  if (!end && (setup.route || setup.mode === 1 || setup.mode === 3 || setup.mode === 5)) {
    end = pick(nodes, targets.at(-1) ?? start, random)
  }
  if (end) targets.push(end)
  if (setup.mode === 1 && setup.laps > 1 && end !== start) targets.push(start)
  return { start, targets }
}

function build(start: Node, targets: Node[], circuit: boolean) {
  const path: Step[] = [{ x: start.x, z: start.z, y: start.height, d: 0 }]
  const stops: Step[] = []
  const used = new Set<Node>()
  let prev = start, length = 0
  for (const target of targets) {
    if (target === prev) continue
    const leg = connect(prev, target, used)
    for (const node of leg) {
      length += dist(node, prev)
      path.push({ x: node.x, z: node.z, y: node.height, d: length })
      if (circuit) used.add(prev)
      prev = node
    }
    stops.push(path.at(-1)!)
  }
  return { path, length, stops }
}

export function planner(terrain: Terrain) {
  const nodes = network(terrain)
  return {
    nodes,
    plan(setup: Setup): Course {
      const { start, targets } = destinations(nodes, terrain.spawn, setup)
      const { path, length, stops } = build(start, targets, setup.mode === 1)
      const heading = path[1] ?? (setup.start ? start.edges[0] : undefined)
      const yaw = heading ? yawTo(start, heading) : terrain.spawn.yaw
      const spawn = { x: start.x, z: start.z, yaw }
      return { path, stops, spawn, length, drop: start.height - path.at(-1)!.y }
    },
  }
}
export function atDistance(course: Course, d: number) {
  const { path } = course
  if (path.length === 1) return { ...path[0], yaw: course.spawn.yaw, pitch: 0 }
  let lo = 0, hi = path.length - 1
  while (hi > lo + 1) {
    const i = (hi + lo) >> 1
    if (path[i].d < d) lo = i
    else hi = i
  }
  const a = path[lo], b = path[hi]
  const t = Math.max(0, Math.min(1, (d - a.d) / (b.d - a.d)))
  return {
    x: a.x + t * (b.x - a.x), z: a.z + t * (b.z - a.z), y: a.y + t * (b.y - a.y),
    d, yaw: yawTo(a, b), pitch: Math.atan2(b.y - a.y, b.d - a.d),
  }
}
