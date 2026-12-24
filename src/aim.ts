import { anchor } from './levels'
import type { Point } from './camera'
import type { Controls } from './input'
import type { Simulation } from './physics'

// Retry creates a new Simulation but reuses the player's progress object.
const history = new WeakMap<Simulation['score']['p'], { index: number; path: Point[] }>()
export class ShotTrace {
  path: Point[]
  constructor(private s: Simulation) {
    const last = history.get(s.score.p)
    this.path = last?.index === s.index ? last.path : []
    history.set(s.score.p, { index: s.index, path: this.path })
  }
  start() {
    this.path = [{ ...anchor }]
    history.set(this.s.score.p, { index: this.s.index, path: this.path })
  }
  sample() {
    const p = this.s.projectile?.body.position
    const last = this.path.at(-1)
    if (p && last && Math.hypot(p.x - last.x, p.y - last.y) >= 10) this.path.push({ ...p })
  }
}

export function drawAim(c: CanvasRenderingContext2D, controls: Controls) {
  const { s, trace, target } = controls
  if (controls.camera.inspection && controls.inspected) {
    c.save()
    c.beginPath()
    for (const point of controls.inspected.body.vertices) c.lineTo(point.x, point.y)
    c.closePath()
    c.lineWidth = 5
    c.strokeStyle = '#fff67a'
    c.stroke()
    c.restore()
  }
  const show = s.phase === 'ready' && s.score.p.previousShot && trace.path.length > 1
  if (!show && !target) return
  c.save()
  c.beginPath()
  if (show) {
    c.setLineDash([9, 12])
    c.globalAlpha = 0.7
    for (const p of trace.path) c.lineTo(p.x, p.y)
  } else if (target) {
    const { x, y } = target
    c.arc(x, y, 39, 0, 2 * Math.PI)
    for (const sign of [-1, 1]) {
      c.moveTo(x + sign * 28, y)
      c.lineTo(x + sign * 52, y)
      c.moveTo(x, y + sign * 28)
      c.lineTo(x, y + sign * 52)
    }
  }
  c.lineWidth = 8
  c.strokeStyle = '#080d2b'
  c.stroke()
  c.lineWidth = 4
  c.strokeStyle = show ? '#66fffb' : '#ffdb22'
  c.stroke()
  c.restore()
}
