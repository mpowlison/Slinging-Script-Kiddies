import { bossNames, bossVariant } from './bosses'
import { levels, type Level } from './levels'
import { Simulation, type Cue } from './physics'
import { next, practiceCopy, type Progress } from './progress'

const rules = {
  duel: ['Pass & play', 'Two players, same team. A clear beats a loss, then highest score wins.'],
  boss: ['Boss rematch', 'Select a cleared world (1–6) to face its alternate boss. Watch for openings.'],
  friday: ['Friday Deployment', 'Clear a full world in order without losing. Starts at its first level.'],
  budget: ['Budget Cuts', 'One fewer launch.'],
  blind: ['Zero Trust', 'No aiming guides or automatic powers.'],
  intern: ['Intern Only', 'Every shot uses the Intern.'],
  freeze: ['Change Freeze', 'No special powers.'],
  timed: ['Incident Response', 'Clear within 30 seconds of simulation time.'],
  rescue: ['Disaster Recovery', 'Recover every data crate and clear the level. Choose a level with data.'],
  outage: ['Production Outage', 'Clear the level and score 10,000 points plus 4,000 per world.'],
}
type Challenge = keyof typeof rules
export function challenges(p: Progress) {
  return `<label>Level <select id="challenge-level">${levels
    .slice(0, next(p) + 1)
    .map((l, i) => `<option value="${i}">${i + 1}. ${l.title}</option>`)
    .join('')}</select></label>
    <small>Practice only • campaign progress will not change.</small><p role="status" id="challenge-error"></p><div class="mode-grid">${Object.entries(
      rules,
    )
      .map(
        ([id, [title, description]]) =>
          `<button class="chip" data-go="challenge:${id}" ${id === 'intern' && !p.intern ? 'disabled' : ''}>${title}<small>${id === 'intern' && !p.intern ? 'Unlock at 15 stars' : description}</small></button>`,
      )
      .join('')}</div>`
}
export type Outcome = { route: string; label: string; summary: string; passed: boolean }
export class Session {
  mode: Challenge | 'workshop' | 'sandbox' | 'replay'
  first?: { score: number; won: boolean; fate?: number }
  cursor = 0
  private guard?: () => void
  constructor(
    mode: Session['mode'],
    public custom?: Level[],
    public recording?: Simulation,
  ) {
    this.mode = mode
  }
  static challenge(id: string, i: number, p: Progress) {
    if (!Object.hasOwn(rules, id) || i > next(p) || !levels[i] || (id === 'intern' && !p.intern)) return
    if (id === 'boss' && (i >= 30 || !p.stars[i - (i % 5) + 4])) return
    if (id === 'rescue' && !levels[i].pieces.some((piece) => piece.mat === 'data')) return
    return new Session(id as Challenge)
  }
  create(i: number, p: Progress, cue: (e: Cue) => void) {
    const copy = practiceCopy(p),
      mode = this.mode
    copy.badges = []
    if (mode === 'blind') copy.previousShot = copy.assist = copy.autoPower = false
    if (mode === 'intern') copy.hero = 6
    if (this.recording) {
      copy.hero = this.recording.progress.hero
      copy.autoPower = false
      this.cursor = 0
    }
    const s = new Simulation(i, copy, cue, this.custom?.[i], mode === 'sandbox')
    if (mode === 'budget' && s.queue.length > 1) s.queue.pop()
    if (mode === 'intern') s.queue.fill(6)
    if (mode === 'boss') this.guard = bossVariant(s)
    s.noPower = mode === 'freeze'
    s.internFate = this.recording?.internFate ?? this.first?.fate
    return s
  }
  beforeTick(s: Simulation) {
    this.guard?.()
    if (this.mode === 'timed' && s.time >= 30) s.phase = 'lost'
    const tape = this.recording
    if (!tape) return
    while (tape.replay[this.cursor]?.tick === s.ticks) {
      const a = tape.replay[this.cursor++]
      if (a.kind === 'launch') s.launch(a.point!)
      else s.power(a.point)
    }
    if (s.ticks > tape.ticks + 240) s.phase = 'lost'
  }
  label(s: Simulation) {
    switch (this.mode) {
      case 'boss':
        return bossNames[s.level.world]
      case 'workshop':
        return `Custom • ${s.index + 1}/${this.custom!.length}`
      case 'sandbox':
        return ''
      case 'duel':
        return `Player ${this.first ? 2 : 1}`
      case 'timed':
        return `Incident Response • ${Math.max(0, Math.ceil(30 - s.time))}s`
      case 'outage':
        return `Target: ${10000 + 4000 * (s.level.world + 1)}`
      case 'replay':
        return 'Replay • Esc to pause'
      default:
        return rules[this.mode][0]
    }
  }
  result(s: Simulation): Outcome {
    const won = s.phase === 'won',
      score = s.score.value,
      mode = this.mode
    if (this.recording)
      return {
        route: 'original',
        label: 'BACK TO RESULTS',
        summary:
          score === this.recording.score.value ? 'Replay complete' : 'Replay diverged from the original.',
        passed: won,
      }
    if (this.custom) {
      const more = s.index + 1 < this.custom.length
      return {
        route: !won ? 'restart' : more ? 'advance' : 'workshop',
        label: !won ? 'RETRY' : more ? 'NEXT LEVEL' : 'WORKSHOP',
        summary: this.label(s),
        passed: won,
      }
    }
    if (mode === 'duel') {
      const a = this.first
      if (!a)
        return {
          route: 'pass',
          label: 'PLAYER 2',
          summary: `Player 1: ${score}. Pass the device.`,
          passed: won,
        }
      const diff = Number(a.won) - Number(won) || a.score - score
      return {
        route: 'challenges',
        label: 'CHALLENGES',
        summary: `Player 1: ${a.score} • Player 2: ${score} • ${diff === 0 ? 'Draw' : `Player ${diff > 0 ? 1 : 2} wins`}`,
        passed: won,
      }
    }
    if (mode === 'friday' && won && s.index % 5 !== 4)
      return {
        route: 'advance',
        label: 'NEXT LEVEL',
        summary: `Streak: ${(s.index % 5) + 1} / 5`,
        passed: true,
      }
    const passed =
      won &&
      (mode !== 'rescue' || ![...s.objects.values()].some((o) => o.mat === 'data')) &&
      (mode !== 'outage' || score >= 10000 + 4000 * (s.level.world + 1))
    return {
      route: 'challenges',
      label: 'CHALLENGES',
      summary: `${this.label(s)} • ${passed ? 'Challenge cleared' : 'Challenge failed'}`,
      passed,
    }
  }
}
