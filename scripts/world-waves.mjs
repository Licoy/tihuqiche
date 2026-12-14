// Tileable directional spectrum. Encodes the two slopes and crest height in RGB.
// Run with Node and ImageMagick from the repository root.
import { execFileSync } from 'node:child_process'
const size = 512, count = size * size
const rgba = Buffer.alloc(count * 3)
const dx = new Float32Array(count), dz = new Float32Array(count), height = new Float32Array(count)
let seed = 19891011
const random = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296
for (let i = 0; i < 2048; i++) {
  const wavelength = 2 ** (1.3 + random() * 5.5)
  const angle = (random() - random()) * 1.8
  const x = Math.round(Math.cos(angle) * wavelength), z = Math.round(Math.sin(angle) * wavelength)
  const k = Math.PI * 2 / size, phase = random() * 2 * Math.PI
  const amplitude = 0.006 / wavelength ** 1.35
  const a = Math.sin(k * x), b = Math.cos(k * x)
  for (let j = 0; j < size; j++) {
    let c = Math.cos(phase + k * z * j), s = Math.sin(phase + k * z * j)
    for (let l = j * size; l < (j + 1) * size; l++) {
      dx[l] += c * amplitude * x
      dz[l] += c * amplitude * z
      height[l] += s * amplitude
      const next = c * b - s * a
      s = s * b + c * a
      c = next
    }
  }
}
for (const [channel, data] of [dx, dz, height].entries()) {
  const norm = 42 / Math.sqrt(data.reduce((sum, n) => sum + n * n, 0) / count)
  for (let i = 0; i < count; i++) rgba[i * 3 + channel] = Math.max(0, Math.min(255, 128 + norm * data[i]))
}
execFileSync('magick', ['-size', '512x512', '-depth', '8', 'rgb:-', '-quality', '95', 'public/world/swell.webp'], { input: rgba })
