import type { Simulation } from './physics'

import { levels } from './levels'
import { heroes } from './roster'
const levelCount = levels.length
const heroCount = heroes.length
export const badges = [
  ['Have You Tried Rebooting?', 'Win your first level.', 'power'],
  ['One Shot, One Ticket', 'Win with a single shot.', 'target'],
  ['Coffee Dependency', 'Use Caffeine Overdrive 25 times.', 'cup'],
  ['Per My Last Email', 'Defeat three villains with Mel.', 'mail'],
  ['Audit Season', 'Clear a structure with Compliance Bomb.', 'file'],
  ['Unplanned Downtime', 'Destroy 100 racks.', 'server'],
  ['Rubber Duck Debugging', 'Collect ducks in five levels.', 'duck'],
  ['Production Environment', 'Break 20 objects in a single launch.', 'bolt'],
  ['Friday Deployment', 'Win after a complete miss.', 'bomb'],
  ['Works on My Machine', 'Win with the Intern.', 'laptop'],
  ['Zero Trust', 'Beat a world in order without a loss.', 'shield'],
  ['Chief Destruction Officer', 'Three stars in all 35 levels.', 'crown'],
  ['Full Stack', 'Reach an 8× combo.', 'bolt'],
  ['Backup Plan', 'Rescue data in five levels.', 'file'],
  ['On Call', 'Complete 10 bonus objectives.', 'target'],
  ['Discharged', 'Clear the entire campaign.', 'shield'],
  ['Doctor’s Orders', 'Win with Dr. Quack.', 'duck'],
  ['Cross Training', 'Win with every finishing hero.', 'crown'],
]
export const clinicModes = {
  mandatory: 'Mandatory Therapy',
  new: 'New Incidents Only',
  review: 'Performance Review',
  off: 'Decline Treatment',
} as const

const fresh = () => ({
  stars: Array<number>(levelCount).fill(0),
  best: Array<number>(levelCount).fill(0),
  heroWins: Array<number>(heroCount).fill(0),
  wins: 0,
  losses: 0,
  shots: 0,
  defeats: 0,
  oneShots: 0,
  objectives: 0,
  bestCombo: 0,
  highScore: 0,
  savedAt: 0,
  badges: [] as number[],
  ducks: [] as number[],
  data: [] as number[],
  coffee: 0,
  mel: 0,
  racks: 0,
  streak: -1,
  intern: false,
  quack: false,
  costume: 0,
  answers: [] as number[],
  keys: {} as Record<string, string>,
  hero: 0,
  intro: false,
  introAuto: true,
  visits: 0,
  music: 0.32,
  sfx: 0.75,
  voice: 0.65,
  mute: false,
  reduced: typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches,
  shake: 0.55,
  assist: true,
  contrast: false,
  previousShot: false,
  showAngle: true,
  showPower: true,
  tapAim: false,
  autoPower: false,
  clinicMode: 'new' as keyof typeof clinicModes,
  colorblind: false,
  vibration: true,
  particleScale: 1,
  textScale: 1,
  gameSpeed: 1,
})
export type Progress = ReturnType<typeof fresh>
const key = 'slingingScriptKiddies:1'
const transient = new WeakSet<Progress>()
export function practiceCopy(p: Progress): Progress {
  const copy = structuredClone(p)
  transient.add(copy)
  return copy
}

export const stars = (p: Progress) => p.stars.reduce((a, b) => a + b, 0)
export const next = (p: Progress) => (p.stars.includes(0) ? p.stars.indexOf(0) : levelCount - 1)
const complete = (p: Progress) => p.stars.every((n) => n > 0)
const costumes = ['Classic', '15 stars', '45 stars', 'Campaign clear']
export function canWear(p: Progress, costume: number): boolean {
  return (
    costume === 0 ||
    (costume === 1 && stars(p) >= 15) ||
    (costume === 2 && stars(p) >= 45) ||
    (costume === 3 && complete(p))
  )
}

export function statsPanel(p: Progress): string {
  const rows = [
    ['Levels cleared', p.stars.filter(Boolean).length],
    ['Stars', stars(p)],
    ['Perfect clears (levels)', p.stars.filter((n) => n === 3).length],
    [
      'Most winning defender',
      p.heroWins.some(Boolean) ? heroes[p.heroWins.indexOf(Math.max(...p.heroWins))][0] : '—',
    ],
    ['Coffees consumed', p.coffee],
    ['Estimated rack damage', `$${(p.racks * 4200).toLocaleString()}`],
    ['Wins', p.wins],
    ['Losses', p.losses],
    ['Shots in finished runs', p.shots],
    ['Villains defeated', p.defeats],
    ['One-shot wins', p.oneShots],
    ['Objectives', p.objectives],
    ['Best combo', `${p.bestCombo}×`],
    ['High score', p.highScore],
    ['Racks destroyed', p.racks],
    ['Ducks', p.ducks.length],
    ['Data crates', p.data.length],
    ['Awards', p.badges.length],
  ]
  return `<section class="stats"><h3>Career</h3><dl>${rows
    .map(([name, value]) => `<dt>${name}</dt><dd>${value.toLocaleString()}</dd>`)
    .join('')}</dl><h4>Costumes</h4>${costumes
    .map((goal, i) => `<p>${i + 1}: ${canWear(p, i) ? 'Unlocked' : goal}</p>`)
    .join('')}</section>`
}

function invalid(): never {
  throw new Error('Invalid save data')
}
function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) invalid()
  return value as Record<string, unknown>
}
const ranges: Partial<Record<keyof Progress, [number, number]>> = {
  music: [0, 1],
  sfx: [0, 1],
  voice: [0, 1],
  shake: [0, 1],
  particleScale: [0, 1],
  textScale: [0.85, 1.25],
  gameSpeed: [0.5, 1],
  streak: [-1, levelCount - 1],
  visits: [0, levelCount - 1],
  hero: [0, heroCount - 1],
  costume: [0, costumes.length - 1],
  bestCombo: [0, 8],
  savedAt: [0, 8640000000000000],
}
const sliders = new Set(['music', 'sfx', 'voice', 'shake', 'particleScale', 'textScale', 'gameSpeed'])

// Whitelist fields rather than merging arbitrary imported properties into live state.
export function parseProgress(value: unknown): Progress {
  const raw = record(value),
    p = fresh()
  if (!Object.hasOwn(raw, 'clinicMode') && Object.hasOwn(raw, 'skipClinic')) {
    if (typeof raw.skipClinic !== 'boolean') invalid()
    p.clinicMode = raw.skipClinic ? 'off' : 'new'
  }
  if (!Array.isArray(raw.stars) || ![30, levelCount].includes(raw.stars.length)) invalid()
  for (const name of Object.keys(p) as (keyof Progress)[]) {
    if (!Object.hasOwn(raw, name)) continue
    const v = raw[name],
      fallback = p[name]
    if (name === 'clinicMode') {
      if (typeof v !== 'string' || !Object.hasOwn(clinicModes, v)) invalid()
    } else if (typeof fallback === 'boolean') {
      if (typeof v !== 'boolean') invalid()
    } else if (typeof fallback === 'number') {
      const [min, max] = ranges[name] ?? [0, Number.MAX_SAFE_INTEGER]
      if (
        typeof v !== 'number' ||
        !Number.isFinite(v) ||
        v < min ||
        v > max ||
        (!sliders.has(name) && !Number.isSafeInteger(v))
      )
        invalid()
    } else if (name === 'keys') {
      const entries = Object.entries(record(v))
      if (entries.length > 64) invalid()
      for (const [action, code] of entries) {
        if (
          !/^[a-z][a-z0-9_.-]{0,47}$/.test(action) ||
          action in Object.prototype ||
          action === 'prototype' ||
          typeof code !== 'string' ||
          !/^[A-Z][A-Za-z0-9]{1,47}$/.test(code)
        )
          invalid()
        p.keys[action] = code
      }
      continue
    } else {
      if (!Array.isArray(v)) invalid()
      const limit = name === 'badges' ? badges.length : name === 'heroWins' ? heroCount : levelCount
      const max =
        name === 'stars' ? 3 : name === 'best' || name === 'heroWins' ? Number.MAX_SAFE_INTEGER : limit - 1
      if (v.length > limit) invalid()
      if (name === 'answers') {
        // JSON represents unanswered holes as null. Restore holes rather than counting them as replies.
        p.answers.length = v.length
        v.forEach((answer, i) => {
          if (answer === null || answer === 0) return
          if (answer !== 1 && answer !== 2) invalid()
          p.answers[i] = answer
        })
        continue
      }
      if (v.some((n) => !Number.isSafeInteger(n) || n < 0 || n > max)) invalid()
      if (name === 'stars' || name === 'best' || name === 'heroWins') {
        if (v.length !== (name === 'heroWins' ? heroCount : raw.stars.length)) invalid()
        p[name].splice(0, v.length, ...v)
      } else if (name === 'badges' || name === 'ducks' || name === 'data') p[name] = [...new Set<number>(v)]
      continue
    }
    Object.assign(p, { [name]: v })
  }
  p.highScore = Math.max(p.highScore, ...p.best)
  p.wins = Math.max(p.wins, p.stars.filter(Boolean).length)
  p.intern = stars(p) >= 15
  p.quack = complete(p)
  if ((p.hero === 6 && !p.intern) || (p.hero === 7 && !p.quack)) p.hero = 0
  if (!canWear(p, p.costume)) p.costume = 0
  return p
}

let status = 'No local save yet.'
export const saveStatus = () => status
function timestamp(p: Progress) {
  return p.savedAt
    ? `Saved locally: ${new Date(p.savedAt).toLocaleString()}`
    : 'Local save loaded (date unknown).'
}
export function load(): Progress {
  let saved: string | null
  try {
    saved = localStorage.getItem(key) ?? localStorage.getItem('angryNerds:1')
  } catch {
    status = 'Storage unavailable. Export before leaving to keep your progress.'
    return fresh()
  }
  if (saved === null) {
    status = 'No local save yet.'
    return fresh()
  }
  try {
    const p = parseProgress(JSON.parse(saved))
    status = timestamp(p)
    return p
  } catch {
    status = 'Could not read local progress. Import a valid backup.'
    return fresh()
  }
}
export function save(p: Progress): boolean {
  if (transient.has(p)) return false
  try {
    const savedAt = Date.now()
    localStorage.setItem(key, JSON.stringify({ ...p, savedAt }))
    p.savedAt = savedAt
    status = timestamp(p)
    return true
  } catch {
    status = 'Not saved: storage unavailable or full. Export before leaving.'
    return false
  }
}
// Completed levels from older saves remain replayable without backfilling visits.
export const needsVisit = (p: Progress, destination: number) =>
  p.clinicMode === 'mandatory' ||
  (p.clinicMode === 'new' && destination === next(p) && !p.stars[destination] && destination > p.visits)

export function reset(p: Progress) {
  Object.assign(p, fresh())
  save(p)
}
export const combos = [
  '',
  '',
  'Mild Inconvenience',
  'Technical Difficulties',
  'Major Incident',
  'Absolute Pandemonium',
  'Career-Limiting Event',
  'Emergency Board Meeting',
  'HR WOULD LIKE A WORD',
]
function starCheck(used: number, left: number, enemies: number, objective: boolean, score: number) {
  const par = Math.ceil((used + left) / 2),
    target = (enemies + 1) * 9000
  const perfect = used === 1 || (used <= par && (objective || score >= target))
  return { par, target, rating: perfect ? 3 : left > 0 || objective ? 2 : 1 }
}

export function starFeedback(s: Simulation): string {
  const q = s.score
  const { par, target, rating } = starCheck(s.used, s.queue.length, s.initial, q.objective, q.value)
  if (s.phase === 'won' && rating === 3) {
    return `Three stars! ${s.used === 1 ? 'One-shot clear.' : q.objective ? 'Under par with the objective.' : 'Score target reached within par.'}`
  }
  return `Three stars: clear in one shot, or use at most ${par} shots and either complete “${s.level.objective}” or score ${target.toLocaleString()} points including bonuses.`
}

export class Score {
  value = 0
  combo = 0
  last = -10
  kills = 0
  broken = 0
  missed = false
  rescued = false
  duck = false
  rating = 0
  objective = false
  constructor(
    public p: Progress,
    public level: number,
    public notify: (msg: string) => void,
  ) {}
  award(id: number) {
    if (!this.p.badges.includes(id)) {
      this.p.badges.push(id)
      this.notify(badges[id][0])
      save(this.p)
    }
  }
  add(base: number, t: number) {
    this.combo = t - this.last < 1.25 ? Math.min(this.combo + 1, 8) : 1
    this.last = t
    this.p.bestCombo = Math.max(this.p.bestCombo, this.combo)
    if (this.combo === 8) this.award(12)
    const points = base * this.combo
    this.value += points
    return points
  }
  collect(kind: 'ducks' | 'data') {
    if (kind === 'ducks') this.duck = true
    else this.rescued = true
    if (!this.p[kind].includes(this.level)) this.p[kind].push(this.level)
    if (this.p.ducks.length >= 5) this.award(6)
    if (this.p.data.length >= 5) this.award(13)
    save(this.p)
  }
  finish(won: boolean, used: number, left: number, hero: number, objective: string, enemies: number) {
    const { p, level: i } = this
    p.shots += used
    if (!won) {
      p.losses++
      p.streak = -1
      save(p)
      return
    }
    this.objective =
      objective === 'Rescue the data' ? this.rescued : objective === 'Find the duck' ? this.duck : left > 0
    this.value += left * 1500 + (this.objective ? 2500 : 0)
    this.rating = starCheck(used, left, enemies, this.objective, this.value).rating
    p.wins++
    p.heroWins[hero]++
    p.defeats += enemies
    p.highScore = Math.max(p.highScore, this.value)
    if (used === 1) p.oneShots++
    if (this.objective) p.objectives++
    p.stars[i] = Math.max(p.stars[i], this.rating)
    p.best[i] = Math.max(p.best[i], this.value)
    if (i % 5 === 0 || p.streak === i - 1) p.streak = i
    this.award(0)
    if (used === 1) this.award(1)
    if (this.missed) this.award(8)
    if (hero === 6) this.award(9)
    if (p.streak === i && i % 5 === 4) this.award(10)
    if (stars(p) === levelCount * 3) this.award(11)
    if (p.objectives >= 10) this.award(14)
    if (hero === 7) this.award(16)
    if (p.heroWins.every((wins) => wins > 0)) this.award(17)
    if (!p.quack && complete(p)) {
      p.quack = true
      this.award(15)
      this.notify('Dr. Quack joined the team!')
    }
    if (!p.intern && stars(p) >= 15) {
      p.intern = true
      this.notify('The Intern joined the team!')
    }
    save(p)
  }
}
