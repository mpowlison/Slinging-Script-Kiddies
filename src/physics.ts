import Matter from 'matter-js'
import type { Body as RigidBody, Constraint as Joint, Vector as Point } from 'matter-js'
import { anchor, floor, floorPads, levels, pad, type Level, type Material } from './levels'
import { ammunition, cellRange, circular, fuseTicks, materials, sprayRadius, ventHeight, ventRadius, words } from './materials'
import { practiceCopy, Score, save, type Progress } from './progress'
import { unleash } from './abilities'
import { snark, pick, notices } from './roster'
const { Body, Bodies, Engine, Composite, Events, Constraint, Vector } = Matter
export const step = 1000 / 120
export const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(n, b))
export const speed = (angle: number, power: number) => ({
  x: Math.cos(angle) * power,
  y: -Math.sin(angle) * power,
})
const gravity = 0.0012
// Matter uses velocity per 60 Hz tick, with semi-implicit gravity on each half-step.
export function trajectory(v: Point, n: number, multiplier = 1) {
  return {
    x: anchor.x + (v.x * n) / 2,
    y: anchor.y + (v.y * n) / 2 + (gravity * multiplier * step * step * n * (n + 1)) / 2,
  }
}
export type ReplayAction = {
  tick: number
  kind: 'launch' | 'power'
  point?: Point
}
export type Entity = {
  body: RigidBody
  mat: Material
  w: number
  h: number
  hp: number
  max: number
  skin: number
  boss: boolean
  drop: number
  fuse?: number
  hit: number
  origin: Point
}
export type Cue = {
  type: 'burst' | 'points' | 'say' | 'shake' | 'ring' | 'audio' | 'cloud' | 'badge' | 'notice' | 'arc'
  end?: Point
  x: number
  y: number
  text: string
  n: number
}
const tactics = ['CAFFEINE RUSH', 'HIGH TIDE', 'BROWNOUT', 'DROP ANCHOR', 'MAGNET', 'LOCKDOWN', 'SOLAR FLARE'] as const
type Tactic = (typeof tactics)[number]
export class Simulation {
  engine = Engine.create({ positionIterations: 10, velocityIterations: 8 })
  objects = new Map<number, Entity>()
  joints: Joint[] = []
  cables: { a: Entity; b: Entity; length: number }[] = []
  private fixtures = new Set<Entity>()
  private shredded = new Set<Entity>()
  private armed = new Set<Entity>()
  queue: number[] = []
  projectile?: Entity
  slam = false
  phase: 'ready' | 'flight' | 'won' | 'lost' = 'ready'
  time = 0
  ticks = 0
  replay: ReplayAction[] = []
  internFate?: number
  noPower = false
  used = 0
  hero = 0
  enemies = 0
  initial = 0
  usedPower = false
  bounced = false
  shotTime = 0
  lastImpact = -1
  endAt = Infinity
  slowUntil = 0
  freeze = 0
  idleSince = 0
  score: Score
  level: Level
  boss?: Entity
  bossAction?: Tactic
  bossTriggered = false
  get gravity() {
    return this.engine.gravity.y
  }
  setGravity(multiplier: number) {
    if (Number.isFinite(multiplier)) this.engine.gravity.y = clamp(multiplier, 0, 4)
  }
  private lastWord = -2
  private nextTaunt = 1.1
  private settled = 0
  private collided = false
  private hits = new Map<Entity, number>()
  private padVelocity?: Point
  constructor(
    public index: number,
    public progress: Progress,
    public event: (e: Cue) => void = () => {},
    customLevel?: Level,
    public readonly sandbox = false,
  ) {
    this.level = customLevel ?? levels[index]
    if (sandbox || customLevel) this.progress = practiceCopy(progress)
    this.score = new Score(this.progress, index, (msg) => this.emit('badge', 0, 0, msg))
    this.engine.gravity.scale = gravity
    this.hero = progress.hero
    this.queue = [
      this.hero,
      ...Array.from(
        { length: this.level.shots - 1 },
        (_, i) => (progress.hero + 1 + i + this.level.world) % 6,
      ),
    ]
    this.add('ground', 720, floor + 110, 3100, 220)
    for (const p of this.level.pieces) {
      const obj = this.add(p.mat, p.x, p.y, p.w, p.h, p.skin, p.boss)

      if (p.mat === 'weight') {
        const cable = Constraint.create({
          bodyB: obj.body,
          pointA: { x: p.x, y: 0 },
          length: p.y,
          stiffness: 0.97,
        })
        Composite.add(this.engine.world, cable)
        this.joints.push(cable)
      }
      if (p.roof) {
        // Breakable fasteners hold the top corners together until a hit shears them.
        for (const post of this.objects.values())
          if (
            !post.body.isStatic &&
            Math.abs(post.origin.y - post.h / 2 - p.y - p.h / 2) < 0.1 &&
            Math.abs(post.origin.x - p.x) < p.w / 2
          ) {
            const joint = Constraint.create({
              bodyA: obj.body,
              bodyB: post.body,
              pointA: { x: post.origin.x - p.x, y: p.h / 2 },
              pointB: { x: 0, y: -post.h / 2 },
              stiffness: 0.46,
              length: 0,
              damping: 0.1,
            })
            Composite.add(this.engine.world, joint)
            this.joints.push(joint)
          }
      }
    }
    this.initial = this.enemies
    this.connectCables()
    if (this.fixtures.size) {
      Events.on(this.engine, 'collisionStart', ({ pairs }) => {
        for (const { bodyA, bodyB, collision } of pairs) {
          const a = this.objects.get(bodyA.id), b = this.objects.get(bodyB.id)
          if (!a || !b || Math.abs(collision.normal.y) < 0.6) continue
          const bin = a.mat === 'shredder' ? a : b
          const item = bin === a ? b : a
          if (bin.mat === 'shredder' && !item.body.isStatic && item.body.position.y < bin.body.bounds.min.y &&
              item.body.velocity.y > 0) this.shredded.add(item)
        }
      })
    }
    for (let i = 0; i < 55; i++) {
      this.environment()
      Engine.update(this.engine, step)
    }
    Events.on(this.engine, 'collisionStart', ({ pairs }) => {
      if (!this.used) return
      for (const { bodyA: a, bodyB: b, collision } of pairs) {
        const A = this.objects.get(a.id),
          B = this.objects.get(b.id)
        if (!A || !B || this.shredded.has(A) || this.shredded.has(B)) continue
        const diff = Vector.sub(a.velocity, b.velocity)
        const impact = Math.max(Math.abs(Vector.dot(diff, collision.normal)), Vector.magnitude(diff) * 0.45)
        if (impact < 1.35) continue
        this.contact(A, B, impact)
        this.contact(B, A, impact)
      }
    })
  }
  add(mat: Material, x: number, y: number, w: number, h: number, skin = 0, boss = false) {
    const [strength, density, restitution] = materials[mat],
      hp = strength * (boss ? 2.35 : 1)
    const options = {
      density: mat === 'hero' ? density * ([1, 0.85, 1.55, 0.95, 1.25, 1, 1][skin] ?? 1) : density,
      restitution,
      friction: mat === 'officeChair' ? 0.012 : 0.68,
      frictionAir: ammunition.has(mat) ? 0 : mat === 'officeChair' ? 0.002 : 0.007,
      isStatic: ['ground', 'lift', 'swing', 'buoy', 'sprinkler', 'shredder', 'ac'].includes(mat),
      collisionFilter: { group: ammunition.has(mat) ? -1 : 0 },
    }
    const body = circular.has(mat)
      ? Bodies.circle(x, y, w / 2, options)
      : mat === 'gable'
        ? Bodies.trapezoid(x, y, w, h, 0.6, options)
        : Bodies.rectangle(x, y, w, h, options)
    if (mat === 'officeChair') Body.setInertia(body, Infinity)
    if (mat === 'gable') Body.translate(body, { x: 0, y: y + h / 2 - body.bounds.max.y })
    const obj: Entity = { body, mat, w, h, hp, max: hp, skin, boss, origin: { x, y }, hit: -1, drop: 0 }
    Composite.add(this.engine.world, body)
    this.objects.set(body.id, obj)
    if (mat === 'sprinkler' || mat === 'ac' || mat === 'shredder') this.fixtures.add(obj)
    if (mat === 'enemy') {
      this.enemies++
      if (boss) {
        this.boss = obj
        this.bossAction = tactics[this.level.world]
        this.bossTriggered = false
      }
    }
    return obj
  }
  connectCables() {
    if (!this.level.pieces.some(p => p.links?.length)) return
    const objects = [...this.objects.values()]
    const endpoints = this.level.pieces.map(p => objects.find(o =>
      o.mat === p.mat && o.origin.x === p.x && o.origin.y === p.y))
    this.cables = []
    this.level.pieces.forEach((p, i) => {
      for (const j of p.links ?? []) {
        const a = endpoints[i], b = endpoints[j]
        if (a && b) this.cables.push({ a, b, length: Vector.magnitude(Vector.sub(a.origin, b.origin)) })
      }
    })
  }
  private environment() {
    // A cable resists separation, never compression. Account for the half-tick
    // travel before applying equal and opposite impulses at the two hubs.
    for (const { a, b, length } of this.cables) {
      const A = a.body, B = b.body, delta = Vector.sub(B.position, A.position)
      const distance = Vector.magnitude(delta), inverse = A.inverseMass + B.inverseMass
      if (!distance || !inverse) continue
      const axis = Vector.mult(delta, 1 / distance)
      const speed = Vector.dot(Vector.sub(B.velocity, A.velocity), axis)
      const stretch = distance - length
      const pull = speed + Math.min(stretch * 2, stretch * 0.4)
      if (pull <= 0) continue
      const impulse = Vector.mult(axis, pull / inverse)
      if (!A.isStatic) Body.setVelocity(A, Vector.add(A.velocity, Vector.mult(impulse, A.inverseMass)))
      if (!B.isStatic) Body.setVelocity(B, Vector.sub(B.velocity, Vector.mult(impulse, B.inverseMass)))
    }
    if (!this.fixtures.size) return
    for (const { body, mat } of this.objects.values()) {
      if (body.isStatic) continue
      let wet = false, lift = false
      for (const fixture of this.fixtures) {
        const dx = Math.abs(body.position.x - fixture.body.position.x)
        const dy = body.position.y - fixture.body.position.y
        if (fixture.mat === 'sprinkler' && dy > 0 && dx < sprayRadius) wet = true
        if (fixture.mat === 'ac' && ammunition.has(mat) && dx < ventRadius && dy < 0 && dy > -ventHeight) lift = true
      }
      body.friction = wet ? 0.001 : mat === 'officeChair' ? 0.012 : 0.68
      if (lift) Body.setVelocity(body, { x: body.velocity.x, y: body.velocity.y - 0.85 })
    }
  }
  detach(o: Entity) {
    this.joints = this.joints.filter((j) => {
      if (j.bodyA !== o.body && j.bodyB !== o.body) return true
      Composite.remove(this.engine.world, j)
      return false
    })
  }
  remove(o: Entity) {
    this.detach(o)
    this.fixtures.delete(o)
    this.shredded.delete(o)
    this.armed.delete(o)
    if (this.cables.length) this.cables = this.cables.filter(c => c.a !== o && c.b !== o)
    Composite.remove(this.engine.world, o.body)
    this.objects.delete(o.body.id)
    if (o === this.projectile) this.projectile = undefined
    if (o === this.boss) this.boss = undefined
  }
  emit(type: Cue['type'], x = 0, y = 0, text = '', n = 0) {
    this.event({ type, x, y, text, n })
  }
  sound(name: string, n = 0) {
    this.emit('audio', 0, 0, name, n)
  }
  closest(x: number, y: number) {
    let pos = { x: 1110, y: 610 },
      d = Infinity
    for (const o of this.objects.values())
      if (o.mat === 'enemy') {
        const dist = Math.hypot(x - o.body.position.x, y - o.body.position.y)
        if (dist < d) {
          d = dist
          pos = o.body.position
        }
      }
    return pos
  }
  launch(v: Point) {
    if (this.phase !== 'ready') return
    this.phase = 'flight'
    this.shotTime = this.time
    this.settled = 0
    this.used++
    this.hero = this.queue.shift() ?? this.hero
    if (this.sandbox) this.queue.push(this.hero)
    this.collided = this.usedPower = this.bounced = this.slam = false
    this.score.kills = this.score.broken = 0
    this.projectile = this.add('hero', anchor.x, anchor.y, 55, 55, this.hero)
    Body.setVelocity(this.projectile.body, v)
    Body.setAngularVelocity(this.projectile.body, 0.026)
    this.replay.push({ tick: this.ticks, kind: 'launch', point: Vector.clone(v) })
    this.sound('launch')
    this.sound('whistle')
    this.emit('burst', anchor.x, anchor.y, 'launch', 18)
  }
  power(target?: Point) {
    if (this.noPower || this.usedPower) return
    const action: ReplayAction = { tick: this.ticks, kind: 'power' }
    if (target) action.point = Vector.clone(target)
    unleash(this, action.point)
    // The ability owns eligibility checks, including Mel's first bounce.
    if (this.usedPower) this.replay.push(action)
  }
  private contact(o: Entity, other: Entity, impact: number) {
    const { x, y } = o.body.position
    if (o === this.projectile) {
      if (!this.collided || (impact > 9 && this.time - this.lastWord > 0.46)) {
        this.lastWord = this.time
        this.emit('points', x, y - 23, pick(words), 1)
        this.sound('impact')
        this.emit('shake', x, y, '', Math.min(13, impact * 0.75))
        this.freeze = 0.035
      }
      if (this.slam) {
        this.blast(x, y, 224, 27)
        this.slam = false
      }
      if (impact > 4 && this.time - other.hit > 0.6 &&
          (other.mat === 'buoy' || other.mat === 'lift' || other.mat === 'swing')) {
        other.hit = this.time
        this.emit('burst', x, y, 'cell', 12)
        this.sound('sparks')
        this.blast(x, y, 175, 9)
      }
      if (other.mat === 'ground' && x > pad.left && x < pad.right) {
        const strip = floorPads[this.level.world]
        if (strip) {
          this.emit('burst', x, y, 'cell', 18)
          this.sound('sparks')
          // During collisionStart body.velocity is still in half-step units.
          // Read normalized velocity and apply the boost after friction resolves.
          this.padVelocity = { x: Math.min(32, Body.getVelocity(o.body).x + strip.boost), y: -strip.lift }
        } else if (this.level.world === 1) {
          this.emit('burst', x, y, 'glass', 18)
          this.sound('duck')
          Body.setVelocity(o.body, { x: o.body.velocity.x * 0.62, y: -13 })
        }
      }
      if (!this.noPower && !this.collided && this.hero === 5) {
        this.bounced = true
        this.emit('say', x, y - 90, 'TAP A TARGET!')
      }
      this.collided = true
      this.lastImpact = this.time
      if (impact > 7 && other.mat !== 'ground' && other.mat !== 'shield')
        this.blast(x, y, 104, impact * 0.48, false)
    }
    if (o.mat === 'weight' && other.mat === 'ground' && o.body.velocity.y > 4) {
      this.blast(x, y, 166, 10, true, o)
      this.emit('burst', x, floor, 'metal', 16)
    }
    if (!Number.isFinite(o.hp)) return
    const damage =
      impact *
      (ammunition.has(other.mat)
        ? 1.36
        : other.body.isStatic
          ? 1
          : clamp(Math.sqrt(other.body.mass / o.body.mass), 0.58, 1.32))
    this.hits.set(o, Math.max(this.hits.get(o) ?? 0, damage))
  }
  blast(x: number, y: number, r: number, force: number, loud = true, source?: Entity) {
    if (loud) {
      this.sound('boom')
      this.emit('ring', x, y, '', r)
      this.emit('shake', x, y, '', 12)
    }
    for (const o of this.objects.values()) {
      if (o === source || o.body.isStatic || ammunition.has(o.mat)) continue
      const dx = o.body.position.x - x,
        dy = o.body.position.y - y,
        d = Math.hypot(dx, dy),
        f = force * (1 - d / r)
      if (f < 0.4) continue
      if (f > 2.4) this.detach(o)
      const v = o.body.velocity
      Body.setVelocity(o.body, { x: v.x + (dx * f) / (d + 1), y: v.y + (dy * f) / (d + 1) - f * 0.6 })
      if (o.mat !== 'officeChair') Body.setAngularVelocity(o.body, dx * f * 0.00011)
      this.hits.set(o, Math.max(this.hits.get(o) ?? 0, f))
    }
  }
  // Resolve after the engine step, before consuming hits, so a lethal opening
  // shot can trigger the counterattack without being blocked or negated.
  private counterattack(boss: Entity, action: Tactic) {
    this.bossTriggered = true
    const { x, y } = boss.body.position
    this.emit('say', x, y - 90, action + '!')
    this.emit('ring', x, y, 'cell', 126)
    this.sound('sparks')
    switch (action) {
      case 'CAFFEINE RUSH':
        this.blast(x, y, 210, 10, false, boss)
        break
      case 'HIGH TIDE':
        this.detach(boss)
        Body.setVelocity(boss.body, { x: -3, y: -10 })
        this.emit('burst', x, y, 'glass', 20)
        break
      case 'BROWNOUT':
        for (const o of this.objects.values()) {
          if (o.mat !== 'rack') continue
          this.detach(o)
          this.hits.set(o, o.max)
        }
        break
      case 'DROP ANCHOR': {
        const target = this.projectile?.body.position.x ?? x
        const weight = this.add('weight', clamp(target + 125, 620, 1330), -45, 82, 82)
        Body.setVelocity(weight.body, { x: 0, y: 21 })
        break
      }
      case 'MAGNET':
        for (const o of this.objects.values()) {
          if (o.mat !== 'metal') continue
          this.detach(o)
          const delta = Vector.sub(boss.body.position, o.body.position)
          Body.setVelocity(o.body, Vector.mult(Vector.normalise(delta), 13))
          this.emit('burst', o.body.position.x, o.body.position.y, 'rack', 5)
        }
        break
      case 'LOCKDOWN':
        for (const o of this.objects.values()) {
          if (o.mat !== 'shield') continue
          o.max *= 2
          o.hp = o.max
          this.emit('ring', o.body.position.x, o.body.position.y, 'cell', 65)
        }
        break
      case 'SOLAR FLARE':
        for (const o of this.objects.values()) {
          if (o.mat !== 'cell') continue
          this.detach(o)
          Body.setVelocity(o.body, { x: 4, y: -9 })
          o.drop = this.time + 0.4
          this.emit('burst', o.body.position.x, o.body.position.y, 'cell', 10)
        }
        break
    }
  }
  private discharge(x: number, y: number) {
    let nearest: Entity | undefined
    let range = 185
    for (const o of this.objects.values()) {
      if (o.mat !== 'shield' && o.mat !== 'cell' && o.mat !== 'ups' && o.mat !== 'metal') continue
      if (this.time - o.hit < 0.075 || (this.hits.get(o) ?? 0) >= o.hp) continue
      const pos = o.body.position
      const distance = Math.hypot(pos.x - x, pos.y - y)
      if (distance < range) {
        range = distance
        nearest = o
      }
    }
    if (!nearest) return
    const end = Vector.clone(nearest.body.position)
    this.event({ type: 'arc', x, y, end, text: '', n: 0 })
    // A short can pop a normal shield or ignite a cell, but shouldn't shear
    // the fasteners on metal or a reinforced shield by itself.
    const damage = nearest.mat === 'cell' || nearest.mat === 'ups' ? nearest.max : 2
    this.hits.set(nearest, Math.max(this.hits.get(nearest) ?? 0, damage))
  }
  private break(o: Entity) {
    const { mat, body } = o,
      { x, y } = body.position,
      { score, progress: p } = this
    this.remove(o)
    score.broken++
    if (score.broken >= 20) score.award(7)
    this.emit('burst', x, y, mat, mat === 'enemy' ? 28 : 13)
    let base = mat === 'metal' ? 750 : 250,
      label = ''
    switch (mat) {
      case 'enemy':
        this.enemies--
        score.kills++
        base = o.boss ? 5000 : score.kills > 1 ? 2500 : 1000
        label = o.boss ? 'PROMOTED TO MANAGEMENT' : score.kills > 1 ? 'CHAIN REACTION' : 'INCIDENT RESOLVED'
        if (this.hero === 5 && ++p.mel >= 3) score.award(3)
        if (!this.enemies && !this.sandbox) {
          this.endAt = this.time + 0.93
          this.slowUntil = this.time + 0.33
        }
        this.sound('error')
        break
      case 'data':
        score.collect('data')
        base = 1500
        label = 'DATA RESCUED'
        this.sound('star')
        break
      case 'duck':
        score.collect('ducks')
        base = 2500
        label = 'DEBUGGED!'
        this.sound('duck')
        this.blast(x, y, 155, 11)
        break
      case 'phone':
        this.blast(x, y, 285, 13)
        this.emit('ring', x, y, 'cell', 190)
        label = 'YOU’RE ON MUTE!'
        break
      case 'ups':
      case 'cell':
        this.blast(x, y, cellRange, 18)
        this.sound('sparks')
        base = 1250
        label = 'POWER SURGE'
        break
      case 'rack':
        this.discharge(x, y)
        if (++p.racks >= 100) score.award(5)
        base = 750
        label = 'UPTIME: 0s'
        this.sound('sparks')
        break
      case 'coffee':
      case 'printer': {
        this.blast(x, y, mat === 'coffee' ? 223 : 199, 22)
        this.sound(mat === 'coffee' ? 'coffee' : 'paper')
        base = 1500
        label = 'ABSOLUTE CHAOS'
        if (mat === 'printer' && this.objects.size < 57)
          for (let i = -2; i <= 2; i++) {
            const sheet = this.add('paper', x, y, 23, 15)
            Body.setVelocity(sheet.body, { x: i * 6, y: -9 + Math.abs(i) * 2 })
            Body.setAngularVelocity(sheet.body, 0.25)
          }
        break
      }
      case 'shield': {
        const shot = this.projectile?.body
        if (shot && Vector.magnitude(Vector.sub(shot.position, body.position)) < 120)
          Body.setVelocity(shot, Vector.mult(shot.velocity, 0.38))
        this.sound('sparks')
        base = 750
        label = 'ACCESS DENIED'
        break
      }
      default:
        this.sound(mat === 'glass' ? 'glass' : mat === 'wood' ? 'wood' : 'keys')
        if (mat === 'box') {
          base = 500
          label = 'TICKET CLOSED'
        }
    }
    const points = score.add(base, this.time)
    this.sound('combo', score.combo)
    this.emit('points', x, y, '+' + points + ' ' + label)
    if (
      this.hero === 4 &&
      this.usedPower &&
      ![...this.objects.values()].some(
        (q) =>
          isFinite(q.hp) &&
          q.mat !== 'enemy' &&
          Math.abs(q.origin.x - o.origin.x) < 110 &&
          q.mat !== 'duck' &&
          q.mat !== 'data',
      )
    )
      score.award(4)
  }
  tick() {
    this.ticks++
    if (this.phase === 'won' || this.phase === 'lost') return
    this.time += step / 1000
    const t = this.time,
      bounceBefore = this.bounced
    for (const o of this.objects.values()) {
      if (o.mat === 'lift' || o.mat === 'swing') {
        const pos =
          o.mat === 'lift'
            ? { x: o.origin.x, y: o.origin.y + 89 * Math.sin(t * 1.8) }
            : { x: o.origin.x + 44 * Math.sin(t * 2), y: o.origin.y - 28 * Math.sin(t * 2) ** 2 }
        const v = Vector.mult(Vector.sub(pos, o.body.position), 2)
        Body.setPosition(o.body, pos)
        Body.setVelocity(o.body, v)
      }
      if (o.drop && t >= o.drop) {
        Body.setVelocity(o.body, { x: 0, y: 22 })
        o.drop = 0
      }
      if (!o.body.isStatic && o.body.speed > 37) Body.setSpeed(o.body, 37)
    }
    if (this.used) {
      this.environment()
      Engine.update(this.engine, step)
      for (const item of this.shredded) {
        this.sound('paper')
        this.emit('burst', item.body.position.x, item.body.position.y, 'paper', 15)
        if (ammunition.has(item.mat)) this.remove(item)
        else this.break(item)
      }
    }
    if (this.padVelocity && this.projectile) {
      Body.setVelocity(this.projectile.body, this.padVelocity)
      this.padVelocity = undefined
    }
    if (this.bounced && !bounceBefore && this.projectile)
      Body.setVelocity(this.projectile.body, { x: -3, y: -14 })
    let moving = false
    for (const o of this.objects.values()) {
      const { x, y } = o.body.position
      if (o.body.isStatic) continue
      if (o.fuse && this.ticks >= o.fuse) {
        this.break(o)
        moving = true
        continue
      }
      const rolling =
        ammunition.has(o.mat) &&
        y > floor - o.h / 2 - 7 &&
        Math.abs(o.body.velocity.y) < 1 &&
        o.body.speed < 6
      if (o.body.speed > 1.1 && x < 1500 && x > 0 && y < 730 && !rolling) moving = true
      if (x > 1550 || x < -90 || y > 800) {
        if (ammunition.has(o.mat)) this.remove(o)
        else this.hits.set(o, 100)
      }
    }
    if (this.boss && this.bossAction && !this.bossTriggered && this.hits.size)
      this.counterattack(this.boss, this.bossAction)
    for (const [o, d] of this.hits) {
      if (!this.objects.has(o.body.id) || t - o.hit < 0.075) continue
      if (d > 2.25) {
        if (o.mat === 'weight' && this.joints.some((j) => j.bodyB === o.body)) {
          this.emit('points', o.body.position.x, o.body.position.y, 'DOWNLOADING!', 1)
          Body.setVelocity(o.body, { x: o.body.velocity.x * 0.18, y: 6 })
        }
        this.detach(o)
      }
      o.hit = t
      o.hp -= d
      if (o.mat === 'ups' && o.hp <= 0) {
        if (!o.fuse) {
          this.armed.add(o)
          o.fuse = this.ticks + fuseTicks
          this.sound('sparks')
          this.emit('points', o.body.position.x, o.body.position.y, 'UPS ARMED!', 1)
        }
      } else if (o.hp <= 0) this.break(o)
    }
    this.hits.clear()
    // A pending chain reaction can still decide the last shot.
    if (this.armed.size) return
    if (!this.sandbox && this.enemies === 0) {
      if (t >= this.endAt) this.finish(true)
      return
    }
    if (this.phase === 'ready') {
      if (this.enemies && t > this.nextTaunt) {
        const enemy = this.closest(anchor.x, anchor.y)
        this.emit('say', enemy.x, enemy.y - 63, pick(snark))
        this.nextTaunt = t + 7
      }
      return
    }
    this.settled = moving ? 0 : this.settled + step / 1000
    const age = t - this.shotTime
    if (age > 6.3 || (age > 0.68 && this.settled > 0.42) || (age > 1.15 && !this.projectile && !moving)) {
      for (const o of this.objects.values()) if (ammunition.has(o.mat)) this.remove(o)
      this.projectile = undefined
      if (!this.sandbox && !this.score.broken) {
        this.score.missed = true
        this.sound('laugh')
        this.emit('notice', 0, 0, pick(notices))
      }
      save(this.progress)
      if (!this.queue.length) this.finish(false)
      else {
        this.phase = 'ready'
        this.hero = this.queue[0]
        this.idleSince = t
        this.nextTaunt = t + 0.6
      }
    }
  }
  private finish(won: boolean) {
    this.phase = won ? 'won' : 'lost'
    this.score.finish(won, this.used, this.queue.length, this.hero, this.level.objective, this.initial)
  }
}
