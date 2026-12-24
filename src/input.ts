import Matter from 'matter-js'
import { clamp, speed, type Simulation, type Entity } from './physics'
import { anchor } from './levels'
import { ShotTrace } from './aim'
import type { Camera, Point } from './camera'
const radius = 149
export class Controls {
  origin?: Point
  pull = { x: 0, y: 0 }
  angle = 0.304
  power = 21
  aiming = false
  trace: ShotTrace
  private pointers = new Map<number, Point>()
  private gesture?: 'drag' | 'tap' | 'power' | 'pan'
  private pinch = 0
  private lastPull = 0
  private targetId?: number
  inspected?: Entity
  constructor(
    public camera: Camera,
    public s: Simulation,
  ) {
    this.trace = new ShotTrace(s)
  }
  reset() {
    this.inspected = undefined
    this.origin = this.gesture = this.targetId = undefined
    this.pull = { x: 0, y: 0 }
    this.aiming = false
    this.pointers.clear()
    this.pinch = 0
  }
  inspect() {
    if (this.s.phase !== 'ready') return
    this.reset()
    if (this.camera.inspection) this.camera.returnToSling()
    else this.camera.inspect()
  }
  zoom(amount: number) {
    this.camera.zoom = clamp(this.camera.zoom * amount, 0.8, 1.73)
    this.camera.intro = false
  }
  down(e: PointerEvent) {
    const { camera, s } = this
    camera.canvas.setPointerCapture(e.pointerId)
    camera.intro = false
    const point = { x: e.clientX, y: e.clientY }
    this.pointers.set(e.pointerId, point)
    if (this.pointers.size > 1) {
      if (this.gesture === 'drag') {
        this.aiming = false
        this.pull = { x: 0, y: 0 }
      }
      this.origin = this.gesture = undefined
      this.pinch = this.distance()
      return
    }
    this.origin = point
    if (s.phase === 'flight') this.gesture = 'power'
    else if (camera.inspection) this.gesture = 'pan'
    else if (s.score.p.tapAim) this.gesture = 'tap'
    else {
      this.gesture = 'drag'
      this.aiming = true
      this.power = 0
    }
  }
  private distance() {
    const [a, b] = this.pointers.values()
    return Math.hypot(a.x - b.x, a.y - b.y)
  }
  move(e: PointerEvent) {
    const previous = this.pointers.get(e.pointerId)
    if (!previous) return
    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (this.pointers.size >= 2) {
      const d = this.distance()
      if (this.pinch > 1 && d > 1) this.zoom(d / this.pinch)
      this.pinch = d
      return
    }
    if (!this.origin) return
    const x = this.origin.x - e.clientX,
      y = e.clientY - this.origin.y
    if (this.gesture === 'pan') this.camera.pan(e.clientX - previous.x, e.clientY - previous.y)
    else if (this.gesture === 'drag') {
      this.angle = clamp(Math.atan2(y, Math.max(x, 1)), -0.68, 1.44)
      this.power = clamp(Math.hypot(Math.max(0, x), y) / Math.max(53, radius * this.camera.scale), 0, 1) * 23
      this.adjust()
    } else if (Math.hypot(x, y) > 12) this.gesture = undefined
  }
  private adjust() {
    const v = speed(this.angle, (this.power * radius) / 23)
    this.pull = { x: -v.x, y: -v.y }
    if (Math.abs(this.power - this.lastPull) > 2) {
      this.lastPull = this.power
      this.s.sound('pull', this.power / 23)
    }
  }
  up(e: PointerEvent) {
    if (!this.pointers.has(e.pointerId)) return
    this.move(e)
    this.pointers.delete(e.pointerId)
    if (this.pointers.size >= 2) this.pinch = this.distance()
    const gesture = this.gesture
    if (gesture === 'pan' && this.origin && Math.hypot(e.clientX - this.origin.x, e.clientY - this.origin.y) < 10) {
      const point = this.camera.point(e)
      this.inspected = [...this.s.objects.values()].reverse().find(o =>
        o.mat !== 'ground' && Matter.Vertices.contains(o.body.vertices, point))
    }
    this.origin = this.gesture = undefined
    if (gesture === 'drag') this.fire()
    if (gesture === 'power' && this.s.phase === 'flight') this.s.power(this.camera.point(e))
    if (gesture === 'tap' && this.s.phase === 'ready') {
      const p = this.camera.point(e)
      this.angle = clamp(Math.atan2(anchor.y - p.y, Math.max(1, p.x - anchor.x)), -0.68, 1.44)
      if (this.power <= 3) this.power = 21
      this.aiming = true
      this.adjust()
    }
  }
  fire() {
    if (this.s.phase === 'ready' && !this.camera.inspection && this.power > 3) {
      this.trace.start()
      this.s.launch(speed(this.angle, this.power))
    }
    this.reset()
  }
  get target() {
    const { s, targetId } = this
    if (s.phase === 'flight' && s.hero === 5 && !s.usedPower && targetId !== undefined)
      return s.objects.get(targetId)?.body.position
  }
  powerUp() {
    if (this.camera.inspection) {
      const items = [...this.s.objects.values()].filter(o => o.mat !== 'ground')
      const index = this.inspected ? items.indexOf(this.inspected) : -1
      this.inspected = items[index + 1]
      if (this.inspected) Object.assign(this.camera.inspection, this.inspected.body.position)
      return
    }
    this.s.power(this.target)
  }
  update() {
    const { s } = this
    if (s.phase !== 'flight') {
      this.targetId = undefined
      return
    }
    this.trace.sample()
    if (!s.score.p.autoPower || s.usedPower || !s.projectile || !s.enemies || this.pointers.size) return
    const { x, y } = s.projectile.body.position
    const enemy = s.closest(x, y)
    const dx = enemy.x - x,
      dy = enemy.y - y
    // Time area powers near their effective range; Mel must wait for the bounce.
    let deploy = s.time - s.shotTime >= 0.32
    if (s.hero === 2) deploy = Math.abs(dx) < 55
    if (s.hero === 3) deploy = Math.hypot(dx, dy * 0.52) < 205
    if (s.hero === 4) deploy = Math.hypot(dx, dy) < 205
    if (s.hero === 5) deploy = s.bounced
    if (deploy) this.powerUp()
  }
  keyboard(key: string) {
    const { s, camera } = this
    const dx = Number(key === 'ArrowRight') - Number(key === 'ArrowLeft')
    const dy = Number(key === 'ArrowUp') - Number(key === 'ArrowDown')
    if (this.pointers.size || (!dx && !dy && key !== 'Enter')) return
    if (s.phase === 'flight' && s.hero === 5 && !s.usedPower) {
      if (key === 'Enter') return this.powerUp()
      const ids = [...s.objects.values()].filter((o) => o.mat === 'enemy').map((o) => o.body.id)
      if (!ids.length) return
      const i = ids.indexOf(this.targetId ?? -1)
      const direction = dx || -dy
      const next = i < 0 && direction < 0 ? ids.length - 1 : (i + direction + ids.length) % ids.length
      this.targetId = ids[next]
      return
    }
    if (s.phase !== 'ready') return
    if (camera.inspection) {
      if (key === 'Enter') this.inspect()
      else camera.pan(-dx * 50, dy * 50)
      return
    }
    camera.intro = false
    if (key === 'Enter') {
      if (!this.aiming) this.power = 21
      this.fire()
      return
    }
    this.aiming = true
    if (this.power <= 3) this.power = 21
    this.angle = clamp(this.angle + dy * 0.025, -0.68, 1.44)
    this.power = clamp(this.power + dx * 0.45, 4, 23)
    this.adjust()
  }
}
