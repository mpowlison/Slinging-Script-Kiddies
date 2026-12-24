import { Simulation, speed, trajectory } from '../src/physics'
import { load, next, needsVisit, type Progress } from '../src/progress'
import { heroes } from '../src/roster'
import { Session } from '../src/modes'
import { parseProgress, save } from '../src/progress'
import { strict as assert } from 'node:assert'
import { visits } from '../src/clinic'
import { anchor, levels } from '../src/levels'
function check(ok: boolean, why: string) {
  if (!ok) throw new Error(why)
}
const shot = speed(0.48, 21)
const s = new Simulation(0, load())
s.launch(shot)
for (let i = 1; i <= 46; i++) {
  s.tick()
  const pos = s.projectile!.body.position,
    dot = trajectory(shot, i)
  check(Math.hypot(pos.x - dot.x, pos.y - dot.y) < 0.01, 'preview at tick ' + i)
}
function play(sim: Simulation, angle: number, power: number, activation = 0) {
  sim.launch(speed((angle * Math.PI) / 180, power))
  for (let i = 0; i < 940 && sim.phase === 'flight'; i++) {
    sim.tick()
    if ((i === activation && activation > 0) || sim.bounced) sim.power()
  }
}
for (let i = 0; i < heroes.length; i++) {
  const p = load()
  p.hero = i
  const sim = new Simulation(0, p)
  play(sim, 16, 20, 49)
  check(sim.usedPower, 'power ' + i)
}
const loss = new Simulation(0, load())
for (let i = 0; i < 3; i++) play(loss, 78, 6)
check(loss.phase === 'lost', 'lost condition')

function startLevel(index: number, progress: Progress) {
  const sim = new Simulation(index, progress)
  for (let i = 0; i < 285; i++) sim.tick()
  return sim
}

type Strategy = [hero: number, power: number, firstAngleOffset: number]
type Shot = [angle: number, power: number, activation: number]

function* strategies(): Generator<Strategy> {
  // The Intern's random ability isn't suitable for reproducible solutions.
  for (const offset of [0, 6, -4, 12, 20, 30])
    for (const power of [21, 23, 19]) for (const hero of [0, 3, 1, 4, 5, 2]) yield [hero, power, offset]
}

function solve(index: number, progress: Progress) {
  const level = levels[index]
  for (const [hero, power, offset] of strategies()) {
    const trial = structuredClone(progress)
    trial.hero = hero
    const sim = startLevel(index, trial)
    const shots: Shot[] = []
    // Score.finish cannot award three stars beyond par.
    while (shots.length < Math.ceil(level.shots / 2) && sim.phase === 'ready') {
      const target = sim.closest(200, anchor.y)
      const dx = target.x - anchor.x,
        dy = target.y - anchor.y
      const g = 1 / 3
      const discriminant = power ** 4 - g * (g * dx ** 2 - 2 * dy * power ** 2)
      if (discriminant < 0) break
      const aim = (Math.atan((power ** 2 - Math.sqrt(discriminant)) / (g * dx)) * 180) / Math.PI
      const angle = aim + (shots.length ? 0 : offset)
      if (!Number.isFinite(angle) || angle < -38 || angle > 82) break
      const activation =
        sim.hero === 1 ? 28 : sim.hero === 4 || sim.hero === 3 ? Math.max(0, Math.round(dx / 11) - 8) : 0
      shots.push([angle, power, activation])
      play(sim, angle, power, activation)
    }
    if (sim.phase === 'won' && sim.score.rating === 3) return { hero, shots }
  }
  throw new Error(`No three-star solution found for ${index + 1}: ${level.title}`)
}

const progress = load()
for (const [index, level] of levels.entries()) {
  check(needsVisit(progress, index) === (index !== 0), 'appointment before ' + level.title)
  progress.visits = index
  check(!needsVisit(progress, index), 'no appointment on retry')
  const { hero, shots } = solve(index, progress)
  progress.hero = hero
  const sim = startLevel(index, progress)
  for (const o of sim.objects.values())
    if (!o.body.isStatic)
      check(
        Math.hypot(o.body.position.x - o.origin.x, o.body.position.y - o.origin.y) < 6,
        `${index + 1} unstable ${o.mat} at ${o.origin.x},${o.origin.y}`,
      )
  for (const shot of shots) play(sim, ...shot)
  console.log(
    `${index + 1}: ${sim.score.rating} stars, ${heroes[hero][0]}, [degrees,power,activation]: ${JSON.stringify(shots)}`,
  )
  check(sim.phase === 'won' && sim.score.rating === 3, `three-star replay failed for ${level.title}`)
  check(progress.stars[index] === 3 && progress.best[index] > 0, 'persistence')
  check(!needsVisit(progress, index), 'no appointment on replay')
}
check(
  progress.intern && next(progress) === levels.length - 1 && progress.badges.includes(10),
  'campaign progression',
)
check(progress.badges.includes(11), 'three-star campaign badge')
check(
  visits.length === levels.length - 1,
  `expected ${levels.length - 1} appointments, found ${visits.length}`,
)
assert.ok(progress.quack && progress.badges.includes(11))
const migrated = parseProgress({ stars: Array(30).fill(3), best: Array(30).fill(10) })
assert.equal(next(migrated), 30)
assert.equal(parseProgress({ ...migrated, clinicMode: 'review' }).clinicMode, 'review')
assert.throws(() => parseProgress({ stars: migrated.stars, clinicMode: 'unknown' }))
for (const skipClinic of [true, false]) {
  const legacy = parseProgress({ stars: migrated.stars, skipClinic })
  assert.equal(legacy.clinicMode, skipClinic ? 'off' : 'new')
  assert.equal(needsVisit(legacy, 30), !skipClinic)
}
assert.ok(needsVisit({ ...migrated, clinicMode: 'mandatory' }, 0))
assert.ok(!needsVisit({ ...migrated, clinicMode: 'review' }, 30))
assert.equal(migrated.best[34], 0)
assert.throws(() => parseProgress({ stars: Array(35).fill(4) }))
assert.throws(() => parseProgress({ ...progress, keys: { launch: '<invalid>' } }))
progress.answers[3] = 2
assert.equal(parseProgress(JSON.parse(JSON.stringify(progress))).answers[3], 2)
const before = structuredClone(progress)
const silent = () => {}
for (const mode of [
  'blind',
  'budget',
  'intern',
  'freeze',
  'timed',
  'duel',
  'outage',
  'friday',
  'rescue',
] as const) {
  const session = new Session(mode)
  const game = session.create(0, progress, silent)
  assert.equal(game.queue.length, levels[0].shots - Number(mode === 'budget'))
  if (mode === 'blind')
    assert.ok(!game.progress.assist && !game.progress.previousShot && !game.progress.autoPower)
  if (mode === 'intern') assert.ok(game.queue.every((id) => id === 6))
  if (mode === 'timed') {
    game.time = 30
    session.beforeTick(game)
    assert.equal(game.phase, 'lost')
  } else {
    play(game, 16, 20, 49)
    if (mode === 'freeze') assert.ok(!game.usedPower)
  }
  assert.equal(save(game.progress), false)
}
for (let i = 4; i < 30; i += 5) {
  const event = new Session('boss')
  const game = event.create(i, progress, silent)
  const opening = i === 29 ? 480 : 240
  for (let t = 0; t <= opening; t++) {
    event.beforeTick(game)
    if ((i === 19 && t === 0) || (i === 29 && t === 360)) assert.ok(game.noPower)
    game.tick()
  }
  assert.equal(game.initial, game.enemies)
  assert.ok(!game.noPower)
}
assert.deepEqual(progress, before)
console.log(
  `Verified ${levels.length} three-star clears, progression, all abilities, trajectory, stability, defeat, saves and practice modes.`,
)
