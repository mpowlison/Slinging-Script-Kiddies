import { clamp, type Simulation } from './physics'
export type Point = { x: number; y: number }
export class Camera {
  x = 720
  y = 405
  scale = 1
  zoom = 1
  z = 1
  w = 1
  h = 1
  intro = true
  inspection?: Point
  inspect() {
    this.intro = false
    this.zoom = Math.max(this.zoom, 1.4)
    this.inspection = { x: this.x, y: this.y }
  }
  pan(dx: number, dy: number) {
    const p = this.inspection
    if (!p) return
    p.x = clamp(p.x - dx / this.scale, 0, 1440)
    p.y = clamp(p.y - dy / this.scale, 0, 810)
  }
  returnToSling() {
    this.intro = false
    this.inspection = undefined
    this.zoom = 1
  }
  constructor(public canvas: HTMLCanvasElement) {}
  point(e: { clientX: number; clientY: number }) {
    return {
      x: (e.clientX - this.w / 2) / this.scale + this.x,
      y: (e.clientY - this.h / 2) / this.scale + this.y,
    }
  }
  resize() {
    const ratio = Math.min(2, devicePixelRatio)
    this.w = innerWidth
    this.h = innerHeight
    this.canvas.width = this.w * ratio
    this.canvas.height = this.h * ratio
  }
  apply(c: CanvasRenderingContext2D, s: Simulation, dt: number, shake: number) {
    const { w, h } = this,
      fit = Math.min(w / 1440, h / 810),
      dpr = this.canvas.width / w
    const p = s.projectile?.body.position,
      still = s.score.p.reduced
    const pan = still || !this.intro ? 0 : clamp((0.96 - s.time) / 0.68, 0, 1) ** 2
    const follow = !still && s.phase === 'flight' && p && s.enemies
    const ease = dt === 0 || still ? 1 : 1 - Math.exp(-dt * 7.5)
    const zoom = this.zoom * (1 + pan * 0.39 + (follow ? 0.115 : 0))
    this.z += (zoom - this.z) * ease
    this.scale = fit * this.z
    const margin = Math.max(0, 720 - w / (2 * this.scale)) + 35
    const cx = follow ? p.x + 106 : 720 + pan * 340 - (this.zoom - 1) * 411
    const view = this.inspection
    const cy = follow ? clamp(p.y + 48, 65, 414) : 405 + pan * 77
    if (view) {
      const vertical = Math.max(0, 405 - h / (2 * this.scale)) + 80
      view.x = clamp(view.x, 720 - margin, 720 + margin)
      view.y = clamp(view.y, 405 - vertical, 405 + vertical)
    }
    this.x += ((view?.x ?? clamp(cx, 720 - margin, 720 + margin)) - this.x) * ease
    this.y += ((view?.y ?? cy) - this.y) * ease
    const a = still ? 0 : shake * s.score.p.shake
    c.setTransform(dpr, 0, 0, dpr, 0, 0)
    c.fillStyle = '#0b1026'
    c.fillRect(0, 0, w, h)
    c.translate(w / 2 + (Math.random() - 0.5) * a, h / 2 + (Math.random() - 0.5) * a)
    c.scale(this.scale, this.scale)
    c.translate(-this.x, -this.y)
  }
}
