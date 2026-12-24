type Preferences = { music: number; sfx: number; voice: number; mute: boolean }
type Theme = 'menu' | 'game'
type Scene = Theme | 'pause' | 'won' | 'lost'
type Pitch = number | number[]

const clamp = (n: number, max = 1) => Number.isFinite(n) ? Math.max(0, Math.min(max, n)) : 0
const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12)
const hidden = () => typeof document !== 'undefined' && document.hidden

function createMixer(ctx: AudioContext) {
  const master = ctx.createGain()
  master.gain.value = 0
  master.connect(ctx.destination)

  const compressor = ctx.createDynamicsCompressor()
  compressor.threshold.value = -14
  compressor.knee.value = 10
  compressor.ratio.value = 4
  compressor.attack.value = 0.004
  compressor.release.value = 0.14
  compressor.connect(master)

  const mix = ctx.createBiquadFilter()
  mix.type = 'lowpass'
  mix.frequency.value = 6800
  mix.Q.value = -3
  mix.connect(compressor)
  const bus = () => {
    const gain = ctx.createGain()
    gain.connect(mix)
    return gain
  }

  const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
  const samples = noise.getChannelData(0)
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
  return { ctx, master, music: bus(), sfx: bus(), voice: bus(), noise }
}

type Mixer = ReturnType<typeof createMixer>

// Equally spaced pitch targets allow bends and little scoops without a running LFO.
function bend(param: AudioParam, pitch: Pitch, start: number, length: number) {
  if (typeof pitch === 'number') {
    param.setValueAtTime(pitch, start)
    return
  }
  param.setValueAtTime(pitch[0]!, start)
  for (let i = 1; i < pitch.length; i++) {
    param.exponentialRampToValueAtTime(pitch[i]!, start + length * i / (pitch.length - 1))
  }
}

const vowels = { ah: [800, 1250], eh: [570, 1850], ee: [340, 2250], oh: [480, 880], oo: [320, 730], ack: [940, 1560] }
type Syllable = [offset: number, length: number, vowel: keyof typeof vowels, pitch: number[]]

// One clock origin per cue or sixteenth note. All offsets and envelopes are in seconds.
class Sound {
  private readonly mixer: Mixer
  private readonly out: GainNode
  private readonly start: number

  constructor(mixer: Mixer, out: GainNode, start: number) {
    this.mixer = mixer
    this.out = out
    this.start = start
  }

  private hit(source: OscillatorNode | AudioBufferSourceNode, t: number, length: number,
              level: number, attack: number, filters: BiquadFilterNode[] = []) {
    const env = this.mixer.ctx.createGain()
    env.gain.setValueAtTime(0, t)
    env.gain.linearRampToValueAtTime(level, t + Math.min(attack, length * 0.3))
    env.gain.exponentialRampToValueAtTime(level * 0.42, t + length * 0.48)
    env.gain.exponentialRampToValueAtTime(0.00001, t + length)
    env.connect(this.out)
    if (!filters.length) source.connect(env)
    for (const filter of filters) {
      source.connect(filter)
      filter.connect(env)
    }
    source.onended = () => {
      source.disconnect()
      env.disconnect()
    }
    if ('buffer' in source) source.start(t, Math.random() * (1 - length))
    else source.start(t)
    source.stop(t + length)
  }

  tone(at: number, length: number, pitch: Pitch, level: number, wave: OscillatorType = 'sine', attack = 0.005) {
    const osc = this.mixer.ctx.createOscillator()
    osc.type = wave
    bend(osc.frequency, pitch, this.start + at, length)
    this.hit(osc, this.start + at, length, level, attack)
  }

  private band(pitch: Pitch, q: number, at: number, length: number) {
    const filter = this.mixer.ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.Q.value = q
    bend(filter.frequency, pitch, this.start + at, length)
    return filter
  }

  noise(at: number, length: number, pitch: Pitch, level: number, q = 0.8, attack = 0.002) {
    const src = this.mixer.ctx.createBufferSource()
    src.buffer = this.mixer.noise
    this.hit(src, this.start + at, length, level, attack, [this.band(pitch, q, at, length)])
  }

  say(at: number, length: number, vowel: keyof typeof vowels, pitch: number[]) {
    const osc = this.mixer.ctx.createOscillator()
    osc.type = 'sawtooth'
    bend(osc.frequency, pitch, this.start + at, length)
    // Two parallel resonances give the same buzzy source different vowel shapes.
    const formants = vowels[vowel].map(f => this.band(f, 3.5, at, length))
    this.hit(osc, this.start + at, length, 0.48, 0.014, formants)
  }

  bell(at: number, length: number, midi: number, level: number) {
    const f = hz(midi)
    this.tone(at, length, f, level)
    this.tone(at, length * 0.53, f * 2.01, level * 0.26)
  }
}

// Bass root, electric piano voicing, then lead (sixteenth, MIDI note, duration in sixteenths).
type Bar = [number, number[], [number, number, number][]]
const charts: Record<Theme, Bar[]> = {
  menu: [
    [41, [57, 60, 64, 67], [[2, 69, 2], [5, 72, 2], [7, 76, 4], [12, 74, 2], [14, 72, 3]]],
    [40, [55, 59, 62, 67], [[3, 71, 2], [6, 67, 5]]],
    [38, [53, 57, 60, 64], [[2, 65, 2], [5, 69, 2], [7, 72, 4], [12, 76, 3]]],
    [31, [53, 59, 62, 64], [[0, 74, 3], [4, 71, 2], [6, 67, 4], [14, 67, 2]]],
    [41, [57, 60, 64, 67], [[2, 69, 2], [5, 72, 2], [7, 76, 3], [10, 79, 2], [13, 76, 3]]],
    [33, [55, 60, 64, 71], [[3, 72, 3], [7, 69, 5]]],
    [38, [53, 57, 60, 64], [[0, 65, 2], [3, 69, 2], [6, 72, 3], [10, 74, 2], [13, 76, 3]]],
    [36, [52, 55, 59, 62], [[0, 72, 6], [10, 67, 2], [13, 64, 2]]],
  ],
  game: [
    [33, [55, 60, 64, 71], [[0, 69, 2], [3, 72, 2], [6, 76, 2], [8, 74, 2], [11, 72, 3]]],
    [38, [54, 60, 64, 69], [[2, 69, 3], [7, 66, 2], [10, 69, 2], [14, 72, 2]]],
    [41, [57, 60, 64, 67], [[0, 69, 2], [3, 72, 2], [6, 76, 2], [8, 79, 3], [13, 76, 2]]],
    [40, [56, 59, 62, 64], [[2, 74, 3], [6, 71, 2], [9, 68, 4]]],
    [33, [55, 60, 64, 71], [[0, 69, 2], [3, 72, 2], [6, 76, 2], [8, 74, 2], [11, 72, 2], [14, 69, 2]]],
    [36, [52, 55, 59, 62], [[2, 67, 3], [7, 72, 2], [10, 76, 4]]],
    [38, [53, 57, 60, 64], [[0, 77, 2], [3, 76, 2], [6, 74, 3], [10, 69, 2], [13, 65, 2]]],
    [40, [56, 59, 62, 64], [[0, 64, 3], [4, 68, 2], [7, 71, 3], [12, 76, 3]]],
  ],
}

function kick(s: Sound) {
  s.tone(0, 0.31, [142, 61, 50, 46, 44, 42], 0.34, 'sine', 0.002)
  s.noise(0, 0.035, 1350, 0.09)
}

function groove(s: Sound, theme: Theme, step: number, unit: number) {
  const game = theme === 'game'
  const bar = Math.floor(step / 16)
  const beat = step % 16
  const [root, chord, riff] = charts[theme][bar % 8]!
  const fill = bar % 4 === 3
  const secondPass = bar >= 8

  if (beat === 0 || beat === 10 || (beat === 6 && (game || bar % 2 === 0)) || (game && beat === 14 && !fill)) kick(s)
  if (beat === 4 || beat === 12) {
    s.tone(0, 0.16, [237, 164, 145], 0.13, 'triangle')
    s.noise(0, 0.18, [2400, 1350], 0.19)
    s.noise(0.016, 0.12, 1850, 0.12)
  }
  if (beat % 2 === 0 || (game && beat % 8 === 7)) {
    const open = beat === 14 && !fill
    s.noise(0, open ? 0.19 : 0.063, 4900, beat % 4 === 2 ? 0.068 : 0.038, 1.15)
  }
  if (fill && beat > 12) {
    const f = 245 - (beat - 13) * 46
    s.tone(0, 0.18, [f, f * 0.65], 0.12, 'triangle')
  }

  const octaveHit = beat === 3 || (beat === 12 && !fill)
  const pickup = beat === 15 && (fill || game)
  if (beat === 0 || beat === 6 || beat === 10 || octaveHit || pickup || (game && beat === 8)) {
    const next = charts[theme][(bar + 1) % 8]![0]
    const f = hz(pickup ? next - 1 : root + (octaveHit ? 12 : beat === 10 && bar % 2 ? 7 : 0))
    const length = unit * (octaveHit || pickup ? 1.35 : 2.8)
    s.tone(0, length, [f * 1.04, f, f, f], 0.2, 'triangle')
    s.tone(0, length * 0.63, f * 2, 0.063)
  }

  if (beat === 2 || beat === 7 || (beat === 11 && !fill) || (beat === 14 && secondPass)) {
    const length = unit * (beat === 7 ? 3.4 : 1.9)
    chord.forEach((note, i) => s.bell(i * 0.007, length, note, 0.043))
  }
  // Leave space for the rhythm section to answer on the repeat.
  if (secondPass && bar % 4 === 1) return
  for (const [slot, note, duration] of riff) {
    if (slot !== beat) continue
    const f = hz(note)
    s.tone(0, duration * unit, [f * 0.976, f, f, f], 0.127, 'triangle', 0.012)
    s.tone(0, duration * unit * 0.75, f * 2.003, 0.025)
    s.tone(3 * unit, duration * unit, f, 0.029)
  }
}

function finale(s: Sound, won: boolean) {
  if (won) {
    kick(s)
    ;[67, 72, 76, 79, 81, 84].forEach((note, i) => s.bell(i * 0.108, i === 5 ? 1.1 : 0.42, note, 0.19))
    ;[48, 55, 64, 69, 72].forEach(note => s.tone(0.54, 1.25, hz(note), 0.09, 'triangle'))
    s.noise(0.54, 0.65, [4200, 2400], 0.12)
  } else {
    ;[64, 63, 62, 57].forEach((note, i) => {
      const f = hz(note)
      s.tone(i * 0.2, i === 3 ? 0.95 : 0.28, [f, f, f * (i === 3 ? 0.56 : 0.93)], 0.21, 'triangle')
      s.tone(i * 0.2, 0.35, f / 2, 0.13)
    })
    s.say(0.68, 0.64, 'oh', [175, 138, 103, 89])
  }
}

const lines: Syllable[][] = [
  [[0, 0.17, 'ah', [170, 310, 240]], [0.14, 0.34, 'oo', [290, 455, 355, 225]]],
  [[0, 0.24, 'ee', [370, 550, 400]], [0.19, 0.22, 'eh', [430, 330, 265]]],
  [[0, 0.42, 'oh', [95, 175, 135, 92]], [0.32, 0.21, 'ah', [140, 104, 80]]],
  [[0, 0.12, 'eh', [216, 270]], [0.12, 0.12, 'eh', [270, 320]], [0.24, 0.36, 'ah', [320, 490, 310]]],
  [[0, 0.25, 'oo', [290, 185, 205]], [0.2, 0.32, 'ee', [230, 480, 620]]],
  [[0, 0.13, 'ah', [145, 220]], [0.11, 0.22, 'ee', [220, 220, 330]], [0.3, 0.19, 'oh', [165, 165, 110]]],
  [[0, 0.47, 'ah', [250, 510, 360, 470, 230]], [0.36, 0.2, 'ack', [190, 135, 95]]],
]

const cooldown: Record<string, number> = {
  click: 0.045, hover: 0.085, pull: 0.065, launch: 0.15, whistle: 0.38, impact: 0.055,
  glass: 0.12, wood: 0.075, sparks: 0.1, keys: 0.105, coffee: 0.16, paper: 0.11,
  boom: 0.23, duck: 0.32, error: 0.18, combo: 0.055, star: 0.08, unlock: 0.48,
  voice: 0.48, laugh: 0.62, power: 0.26,
}

function effect(s: Sound, name: string, value: number) {
  const jitter = 0.94 + Math.random() * 0.12
  switch (name) {
    case 'click':
      s.tone(0, 0.08, [670, 1020], 0.12)
      s.tone(0.014, 0.09, [380, 245], 0.11, 'triangle')
      break
    case 'hover':
      s.tone(0, 0.083, [520, 670], 0.064)
      break
    case 'pull': {
      const f = 132 + 270 * clamp(value)
      s.tone(0, 0.14, [f * 0.87, f, f * 1.03], 0.103, 'triangle')
      s.noise(0, 0.085, f * 3, 0.047, 2)
      break
    }
    case 'launch':
      s.tone(0, 0.28, [154, 560, 345, 135], 0.19, 'triangle')
      s.noise(0, 0.32, [340, 2350, 950], 0.24, 0.7, 0.025)
      break
    case 'whistle':
      s.tone(0, 0.63, [640, 920, 1050, 965, 710, 420], 0.115, 'sine', 0.06)
      s.noise(0, 0.56, [1600, 950], 0.05, 1, 0.045)
      break
    case 'impact':
      s.tone(0, 0.22, [181 * jitter, 74, 51], 0.29, 'triangle', 0.002)
      s.noise(0, 0.12, [1250, 440], 0.21)
      break
    case 'glass':
      s.noise(0, 0.21, 3500, 0.14)
      ;[1160, 1740, 2320, 1430, 2670].forEach((f, i) => s.tone(i * 0.033, 0.29 - i * 0.028, f * jitter, 0.073 / (1 + i * 0.32)))
      break
    case 'wood':
      s.tone(0, 0.14, [314 * jitter, 217], 0.21, 'triangle')
      s.tone(0.038, 0.125, 487 * jitter, 0.09)
      s.noise(0, 0.085, 970, 0.19, 1.6)
      break
    case 'sparks':
      for (let i = 0; i < 4; i++) {
        s.noise(i * 0.046, 0.047, 3800, 0.115)
        s.tone(i * 0.046, 0.062, [870 + Math.random() * 920, 490], 0.069)
      }
      break
    case 'keys':
      for (const at of [0, 0.052, 0.124]) {
        s.noise(at, 0.048, 1840, 0.17, 1.4)
        s.tone(at, 0.079, [590 + Math.random() * 320, 304], 0.096, 'triangle')
      }
      break
    case 'coffee':
      s.noise(0, 0.34, [650, 1450, 500], 0.11)
      ;[235, 310, 185, 415].forEach((f, i) => s.tone(i * 0.074, 0.125, [f, f * 2.4], 0.14))
      break
    case 'paper':
      s.noise(0, 0.21, [960, 3400, 1500], 0.14, 0.68, 0.04)
      s.noise(0.092, 0.17, [2700, 780], 0.16)
      s.noise(0.18, 0.105, 1950, 0.09)
      break
    case 'boom':
      s.tone(0, 0.74, [127, 56, 42, 36, 33], 0.36, 'triangle')
      s.noise(0, 0.82, [960, 330, 165, 95], 0.38, 0.48)
      s.noise(0, 0.12, 2300, 0.17)
      break
    case 'duck':
      s.say(0, 0.225, 'ack', [285, 420, 255, 195])
      s.say(0.19, 0.175, 'ack', [250, 345, 177])
      break
    case 'error':
      s.tone(0, 0.165, [330, 290], 0.16, 'triangle')
      s.tone(0.125, 0.29, [246, 156], 0.17, 'triangle')
      break
    case 'combo': {
      const note = [60, 63, 65, 67, 70, 72, 75, 79][Math.round(clamp(value - 1, 7))]!
      s.bell(0, 0.215, note, 0.17)
      s.bell(0.06, 0.22, note + 12, 0.096)
      break
    }
    case 'star':
      s.bell(0, 0.28, 76, 0.15)
      s.bell(0.081, 0.46, 83, 0.13)
      break
    case 'unlock':
      ;[60, 67, 72, 76, 79].forEach((n, i) => s.bell(i * 0.082, 0.42, n, 0.143))
      s.tone(0.33, 0.57, hz(60), 0.14, 'triangle')
      break
    case 'voice':
      for (const syllable of lines[Math.round(clamp(value, 6))]!) s.say(...syllable)
      break
    case 'laugh':
      for (let i = 0; i < 4; i++) {
        const f = (320 - i * 32) * jitter
        s.noise(i * 0.135, 0.078, 1100, 0.13)
        s.say(i * 0.135 + 0.02, 0.17, i % 2 ? 'ah' : 'eh', [f, f * 1.27, f * 0.65])
      }
      break
    case 'power':
      s.noise(0, 0.43, [260, 2900], 0.16, 0.85, 0.1)
      s.tone(0, 0.42, [110, 220, 880], 0.18, 'triangle', 0.09)
      s.bell(0.18, 0.46, 76, 0.14)
      s.bell(0.24, 0.52, 81, 0.12)
      break
  }
}

export class AudioSystem {
  private prefs: Preferences = { music: 0.65, sfx: 0.8, voice: 0.9, mute: false }
  private mixer?: Mixer
  private waking = false
  private mode: Scene = 'menu'
  private track?: GainNode
  private timer?: ReturnType<typeof setInterval>
  private step = 0
  private next = 0
  private readonly ready = new Map<string, number>()
  private recent: number[] = []

  unlock(): void {
    if (typeof window === 'undefined' || hidden() || this.mixer?.ctx.state === 'running') return
    if (window.navigator?.userActivation?.isActive === false) return
    if (!this.mixer) {
      const Context = window.AudioContext ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!Context) return
      let ctx: AudioContext | undefined
      try {
        ctx = new Context()
        this.mixer = createMixer(ctx)
      } catch {
        void ctx?.close?.().catch(() => {})
        return
      }
      ctx.onstatechange = this.sync
      if (typeof document !== 'undefined') document.addEventListener('visibilitychange', this.visibility)
      this.applyLevels()
    }
    if (this.mixer.ctx.state === 'running') this.sync()
    else void this.resume(this.mixer.ctx)
  }

  configure(prefs: Preferences): void {
    this.prefs = { music: clamp(prefs.music), sfx: clamp(prefs.sfx), voice: clamp(prefs.voice), mute: prefs.mute }
    this.applyLevels()
    this.sync()
  }

  play(name: string, value = 0): void {
    const m = this.mixer
    if (!m || hidden() || this.prefs.mute || (m.ctx.state !== 'running' && !this.waking)) return
    const delay = cooldown[name]
    const vocal = name === 'voice' || name === 'laugh'
    if (typeof delay !== 'number' || !(vocal ? this.prefs.voice : this.prefs.sfx)) return
    const now = m.ctx.currentTime
    const key = vocal ? 'voice' : name
    if (now < (this.ready.get(key) ?? 0)) return
    if (!vocal) {
      this.recent = this.recent.filter(t => now - t < 0.12)
      if (this.recent.length >= 6) return
      this.recent.push(now)
    }
    this.ready.set(key, now + delay)
    effect(new Sound(m, vocal ? m.voice : m.sfx, now), name, value)
  }

  scene(mode: Scene): void {
    if (mode === this.mode) return
    this.stopClock()
    // Fade the entire old phrase, including notes already scheduled ahead of the switch.
    if (this.track) this.track.gain.setTargetAtTime(0, this.track.context.currentTime, 0.014)
    this.track = undefined
    if (mode !== 'pause' && this.mode !== 'pause') this.step = 0
    this.mode = mode
    this.sync()
  }

  private applyLevels() {
    const m = this.mixer
    if (!m) return
    const now = m.ctx.currentTime
    m.master.gain.setTargetAtTime(this.prefs.mute ? 0 : 0.85, now, 0.012)
    m.music.gain.setTargetAtTime(this.prefs.music * 0.72, now, 0.018)
    m.sfx.gain.setTargetAtTime(this.prefs.sfx, now, 0.012)
    m.voice.gain.setTargetAtTime(this.prefs.voice, now, 0.012)
  }

  private async resume(ctx: AudioContext) {
    // The triggering input can schedule its own cue before the audio clock starts.
    this.waking = true
    try {
      await ctx.resume()
    } catch {
      // A browser that denied playback can retry on the next gesture.
    } finally {
      this.waking = false
    }
    this.sync()
  }

  private visibility = () => {
    const ctx = this.mixer?.ctx
    if (!ctx) return
    if (hidden()) {
      this.stopClock()
      void ctx.suspend().catch(() => {})
    } else {
      void this.resume(ctx)
    }
  }

  private stopClock() {
    if (this.timer !== undefined) clearInterval(this.timer)
    this.timer = undefined
  }

  private sync = () => {
    const m = this.mixer
    if (!m) return
    if (m.ctx.state === 'closed') {
      this.stopClock()
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', this.visibility)
      m.ctx.onstatechange = null
      this.mixer = undefined
      this.track = undefined
      this.ready.clear()
      this.recent = []
      return
    }
    if (m.ctx.state !== 'running' || hidden() || this.prefs.mute || !this.prefs.music || this.mode === 'pause') {
      this.stopClock()
      return
    }
    if (!this.track) {
      this.track = m.ctx.createGain()
      this.track.connect(m.music)
      this.next = m.ctx.currentTime + 0.012
      if (this.mode === 'won' || this.mode === 'lost') {
        finale(new Sound(m, this.track, m.ctx.currentTime), this.mode === 'won')
      }
    }
    if (this.timer !== undefined || this.mode === 'won' || this.mode === 'lost') return
    this.schedule()
    this.timer = setInterval(this.schedule, 45)
  }

  private schedule = () => {
    const m = this.mixer
    if (!m || !this.track || (this.mode !== 'menu' && this.mode !== 'game')) return
    const now = m.ctx.currentTime
    const unit = 15 / (this.mode === 'game' ? 122 : 101)
    const swing = this.mode === 'game' ? 0.09 : 0.16
    // Never dump missed beats into the same audio block after a main-thread stall.
    if (this.next < now) this.next = now + 0.012
    while (this.next < now + 0.14) {
      groove(new Sound(m, this.track, this.next), this.mode, this.step, unit)
      this.next += unit * (this.step % 2 ? 1 - swing : 1 + swing)
      this.step = (this.step + 1) % 256
    }
  }
}
