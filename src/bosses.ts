import Matter from 'matter-js'
import { ammunition } from './materials'
import type { Entity, Simulation } from './physics'

export const bossNames: string[] = [
  'The Patch Manager',
  'The Phisher Twins',
  'The Gatekeeper',
  'The Account Freezer',
  'The Spin Doctor',
  'The Root Administrator',
]

const { Body } = Matter
const shotCategory = 2

export function bossVariant(s: Simulation): () => void {
  const boss = s.boss,
    level = s.index + 1
  if (!boss || ![5, 10, 15, 20, 25, 30].includes(level)) return () => {}

  // Replace the campaign counterattack on this simulation only.
  s.bossAction = undefined
  const guards: Entity[] = []
  let locked = false

  const announce = (text: string) => {
    const { x, y } = boss.body.position
    s.emit('say', x, y - 110, text)
    s.emit('ring', x, y, 'cell', 115)
  }

  const guard = (
    mat: 'wood' | 'shield' | 'metal' | 'enemy',
    dx: number,
    dy: number,
    w: number,
    h: number,
  ) => {
    const { x, y } = boss.body.position
    const o = s.add(mat, x + dx, y + dy, w, h, boss.skin)
    Body.setStatic(o.body, true)
    // Moving guards must not bulldoze the fort or hold up falling enemies.
    o.body.collisionFilter.mask = shotCategory
    if (mat === 'enemy') {
      // Targetable by homing powers, but never a kill, even on a direct hit.
      s.enemies--
      o.hp = o.max = Infinity
    }
    guards.push(o)
  }

  function clear() {
    for (const o of guards) if (s.objects.has(o.body.id)) s.remove(o)
    guards.length = 0
    if (locked) s.noPower = locked = false
  }

  function lock() {
    if (s.noPower) return
    s.noPower = locked = true
    announce('POWER LOCKED!')
  }

  function shutters(t: number) {
    if (!t) {
      announce('SHUTTERS DOWN!')
      for (const side of [-1, 1]) guard('shield', -122, side * 146, 24, 96)
    }
    const gap = 49 + 97 * Math.max(0, 1 - t / 48, (t - 192) / 48)
    guards.forEach((o, i) => {
      Body.setPosition(o.body, { x: o.origin.x, y: o.origin.y + (i ? 1 : -1) * (gap - 146) })
    })
  }

  function rotate(t: number) {
    if (!t) {
      announce('SPIN CYCLE!')
      for (let i = 0; i < 2; i++) guard('metal', 0, 0, 112, 20)
    }
    guards.forEach((o, i) => {
      const angle = (t * Math.PI) / 144 + i * Math.PI
      Body.setPosition(o.body, {
        x: o.origin.x - Math.cos(angle) * 116,
        y: o.origin.y - Math.sin(angle) * 116,
      })
      Body.setAngle(o.body, angle + Math.PI / 2)
    })
  }

  return () => {
    if (s.boss !== boss || s.phase === 'won' || s.phase === 'lost') {
      clear()
      return
    }
    // Each cycle ends with two unobstructed seconds at 120 Hz.
    const active = level === 30 ? 480 : 240
    const t = s.ticks % (active + 240)
    if (t === active) {
      clear()
      announce(level === 20 ? 'POWER RESTORED!' : level === 30 ? 'SYSTEM OFFLINE!' : 'OPEN!')
    }
    if (t >= active) return

    for (const o of s.objects.values())
      if (ammunition.has(o.mat)) o.body.collisionFilter.category = shotCategory

    switch (level) {
      case 5:
        if (!t) {
          announce(s.ticks ? 'REBUILD!' : 'BARRICADE!')
          for (const dy of [-46, 46]) guard('wood', -135, dy, 28, 90)
        }
        break
      case 10:
        if (!t) {
          announce('SPOT THE FAKE!')
          guard('enemy', -205, -15, 91, 91)
          guard('enemy', -92, -135, 91, 91)
        }
        break
      case 15:
        shutters(t)
        break
      case 20:
        if (!t) lock()
        break
      case 25:
        rotate(t)
        break
      case 30:
        if (t < 240) shutters(t)
        else {
          if (t === 240) clear()
          rotate(t - 240)
          if (t === 360) lock()
        }
        break
    }
  }
}
