type Call = [from: number, peak: number, end: number, duration: number, volume: number]

// Hand-drawn frequency contours for local fauna and the distant tram bell.
const gull: Call = [782, 1560, 960, .52, .028]
const warbler: Call = [1820, 2450, 2150, .146, .037]
const swift: Call = [2740, 3320, 2310, .158, .031]
const insect: Call = [3630, 3810, 3635, .068, .013]
const tram: Call = [692, 701, 695, .86, .023]
const chough: Call = [1015, 1470, 682, .268, .029]
const throat: Call = [133, 264, 158, .26, .074]
const biomes: Call[][] = [
  [gull, gull], [chough], [warbler, swift, warbler], [tram, tram],
  [insect, insect, insect, insect], [swift, warbler], [gull, swift, swift], [chough, chough],
]

function sing(ctx: AudioContext, target: AudioNode, notes: Call[]) {
  let start = ctx.currentTime
  for (const [from, peak, end, duration, volume] of notes) {
    const tone = ctx.createOscillator(), amp = ctx.createGain()
    tone.type = from < 250 ? 'triangle' : 'sine'
    tone.frequency.setValueAtTime(from, start)
    tone.frequency.exponentialRampToValueAtTime(peak, start + duration * .29)
    tone.frequency.exponentialRampToValueAtTime(end, start + duration)
    amp.gain.setValueAtTime(.00001, start)
    amp.gain.exponentialRampToValueAtTime(volume, start + duration * .15)
    amp.gain.exponentialRampToValueAtTime(.00001, start + duration)
    tone.connect(amp).connect(target)
    tone.start(start)
    tone.stop(start + duration)
    start += duration * 1.28
  }
}

export function habitat(ctx: AudioContext, target: AudioNode, rider: AudioNode) {
  const wild = ctx.createStereoPanner()
  wild.connect(target)
  let next = 1.63, calling = false
  return (map: number, glide: boolean) => {
    const now = ctx.currentTime
    if (glide && !calling) sing(ctx, rider, [throat, throat])
    calling = glide
    if (now < next) return
    wild.pan.setValueAtTime(Math.sin(now * .7) * .79, now)
    sing(ctx, wild, biomes[map])
    next = now + 5.2 + Math.random() * 8.5
  }
}
