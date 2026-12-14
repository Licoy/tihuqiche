// Adapt only during a ride. The quality setting always caps the native rendering scale.
export class Resolution {
  private duration = 0
  private frames = 0
  private cooldown = 2
  scale = 1

  sample(dt: number) {
    if (this.cooldown > 0) {
      this.cooldown -= dt
      return
    }
    this.duration += dt
    this.frames++
    if (this.duration < 2) return
    const fps = this.frames / this.duration
    this.duration = this.frames = 0
    const change = fps < 32 ? -.1 : fps > 54 ? .05 : 0
    const next = Math.min(1, Math.max(.7, this.scale + change))
    if (next !== this.scale) {
      this.scale = next
      this.cooldown = 4
    }
  }
}
