import Matter from 'matter-js'
import type { Simulation } from './physics.js'
import { save } from './progress'
import { heroes, pick } from './roster'

const { Body, Vector } = Matter

export function unleash(s: Simulation, target?: Matter.Vector) {
  const a = s.projectile
  if (!a || !s.enemies || s.phase !== 'flight' || s.usedPower || (s.hero === 5 && !s.bounced)) return
  const { x, y } = a.body.position,
    v = a.body.velocity
  s.usedPower = true
  s.sound('power')
  if (s.hero === 7) s.sound('duck')
  else s.sound('voice', s.hero)
  s.emit('say', x, y - 64, pick(heroes[s.hero].slice(4)))
  s.score.value += 500
  switch (s.hero) {
    case 0:
      if (++s.progress.coffee >= 25) s.score.award(2)
      save(s.progress)
      s.emit('burst', x, y, 'coffee', 22)
      s.sound('coffee')
      Body.setVelocity(a.body, { x: Math.min(35, Math.max(19, v.x * 1.64)), y: v.y * 1.12 })
      break
    case 1:
      for (const k of [-1, 1]) {
        const pod = s.add('hero', x, y + k * 24, 36, 36, 1)
        Body.setVelocity(pod.body, Vector.rotate({ x: v.x * 1.12, y: v.y }, k * 0.29))
        Body.setAngularVelocity(pod.body, k * 0.07)
      }
      Body.scale(a.body, 0.72, 0.72)
      a.w = a.h = 42
      break
    case 2:
      s.slam = true
      Body.setVelocity(a.body, { x: 0, y: 32 })
      Body.setAngularVelocity(a.body, 0.32)
      break
    case 3:
      s.emit('cloud', x, y, '', 295)
      for (const o of s.objects.values()) {
        const dx = o.body.position.x - x,
          dy = o.body.position.y - y
        if (!o.body.isStatic && o !== a && Math.hypot(dx, dy * 0.52) < 295) {
          s.detach(o)
          Body.setVelocity(o.body, { x: -dx * 0.024, y: -12 })
          o.drop = s.time + 0.59
        }
      }
      break
    case 4:
      s.blast(x, y, 235, 24)
      s.emit('burst', x, y, 'paper', 40)
      s.emit('points', x, y - 35, 'NON-COMPLIANT!', 1)
      s.sound('paper')
      for (let i = 0; i < 10; i++) {
        const paper = s.add('paper', x, y, 27, 15)
        Body.setVelocity(paper.body, Vector.rotate({ x: 14, y: 0 }, (i * Math.PI) / 5))
        Body.setAngularVelocity(paper.body, 0.3)
      }
      break
    case 5: {
      const aim = target ?? s.closest(x, y)
      const direction = Vector.normalise(Vector.sub(aim, { x, y }))
      Body.setVelocity(a.body, Vector.mult(direction, 25))
      s.bounced = false
      break
    }
    case 6: {
      const fate = s.internFate ?? Math.floor(Math.random() * 3)
            s.internFate = fate
      if (fate === 0) {
        const duck = s.add('giant', x, y, 151, 151)
        Body.setVelocity(duck.body, { x: 20, y: 4 })
        s.sound('duck')
      } else if (fate === 1) {
        const vendor = s.add('vendor', s.closest(x, y).x, -65, 123, 183)
        Body.setVelocity(vendor.body, { x: 0, y: 21 })
      } else
        for (let i = 0; i < 7; i++) {
          const chair = s.add('chair', x + 38 * i, y - i * 31, 62, 62)
          Body.setAngularVelocity(chair.body, 0.3)
          Body.setVelocity(chair.body, { x: 12 + i, y: i - 3 })
        }
      s.emit('points', x, y, '+10000 THE INTERN DID WHAT?!')
      s.score.value += 10000
      break
    }
    case 7: {
      s.blast(x, y, 160, 17)
      s.emit('burst', x, y, 'paper', 16)
      const direction = Vector.normalise(Vector.sub(s.closest(x, y), { x, y }))
      Body.setVelocity(a.body, Vector.mult(direction, 28))
      Body.setAngularVelocity(a.body, 0.18)
      break
    }
  }
}
