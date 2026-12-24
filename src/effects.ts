import type { Cue } from './physics'
import { clamp } from './physics'
type Dot = {
  x: number
  y: number
  dx: number
  dy: number
  angle: number
  color: string
  age: number
  life: number
  size: number
  kind: string
}
const colors: Record<string, string[]> = {
  cell: ['#7dffce', '#f6fff2', '#35e8ff'],
  rack: ['#fcee76', '#9aeaff', '#fff'],
  metal: ['#ffc850', '#ffe9a1', '#b8d6ff'],
  box: ['#fffad5', '#f9ab58'],
  glass: ['#fff', '#1fe9ff', '#a2ffff'],
  wood: ['#ffb550', '#8c402b'],
  coffee: ['#ffc111', '#af452b', '#ff7955'],
  enemy: ['#dc94ff', '#6752bb', '#edff59', '#ff45d0'],
  launch: ['#48ffff', '#00c2ff', '#fff'],
  paper: ['#fff', '#ff344d'],
  printer: ['#fff', '#d3dbff'],
  confetti: ['#ffe300', '#fb358d', '#c3ff00', '#00f2ff', '#934dff'],
}
export class Effects {
  dots: Dot[] = []
  labels: (Cue & { age: number })[] = []
  pool: Dot[] = []
  shake = 0
  constructor(public reduced: boolean, public particleScale = 1) {}
  cue(e: Cue) {
    if (e.type === 'shake') {
      this.shake = this.reduced ? 0 : e.n
      return
    }
    if (e.type === 'burst') {
      const palette = colors[e.text] || colors.confetti
      const budget = this.reduced ? Math.min(4, e.n) : e.n
      const count = Math.min(240 - this.dots.length, Math.round(budget * this.particleScale))
      for (let i = 0; i < count; i++) {
        const d = this.pool.pop() ?? ({} as Dot)
        const r = Math.random()
        d.x = e.x
        d.y = e.y
        d.dx = (Math.random() - 0.5) * 650
        d.dy = -80 - r * 420
        d.angle = i
        d.age = 0
        d.life = 0.38 + Math.random() * 0.54
        d.size = 4 + Math.random() * 8
        d.color = palette[i % palette.length]
        d.kind = e.text
        this.dots.push(d)
      }
    } else {
      if (e.type === 'say') this.labels = this.labels.filter((l) => l.type !== 'say')
      if (e.type === 'points') {
        for (const other of this.labels)
          if (other.type === 'points' && Math.abs(other.x - e.x) < 142 && Math.abs(other.y - e.y) < 28)
            e.y -= 35
      }
      if (this.labels.length >= 14) this.labels.shift()
      this.labels.push({ ...e, age: 0 })
    }
  }
  step(dt: number) {
    this.shake *= Math.exp(-dt * 11)
    for (let i = this.dots.length - 1; i >= 0; i--) {
      const d = this.dots[i]
      d.x += d.dx * dt
      d.y += d.dy * dt
      d.dy += 1050 * dt
      d.angle += 6 * dt
      d.age += dt
      if (d.age > d.life) this.pool.push(...this.dots.splice(i, 1))
    }
    for (let i = this.labels.length - 1; i >= 0; i--) {
      const l = this.labels[i]
      l.age += dt
      const life = l.type === 'arc' ? 0.28 : l.type === 'say' ? 1.6 : l.type === 'ring' ? 0.47 : 1.06
      if (l.age > life) this.labels.splice(i, 1)
    }
  }
  draw(c: CanvasRenderingContext2D) {
    for (const d of this.dots) {
      c.save()
      c.translate(d.x, d.y)
      c.rotate(d.angle)
      c.globalAlpha = clamp(3 * (1 - d.age / d.life), 0, 1)
      c.fillStyle = d.color
      const size = d.size
      if (d.kind === 'paper' || d.kind === 'printer') {
        c.fillRect(-size, -size, 2 * size, 2.4 * size)
        c.fillStyle = '#cd3335'
        c.fillRect(-size * 0.6, 2, size * 1.2, 3)
      } else if (d.kind === 'cell' || d.kind === 'rack') {
        c.beginPath()
        c.moveTo(-size, size)
        c.lineTo(0, -2)
        c.lineTo(0, 3)
        c.lineTo(size, -size)
        c.strokeStyle = d.color
        c.lineWidth = 3
        c.stroke()
      } else if (d.kind === 'enemy' || d.kind === 'box') {
        c.beginPath()
        c.arc(0, 0, d.kind === 'enemy' ? size * 1.7 : size * 0.57, 0, 7)
        c.fill()
      } else if (d.kind === 'coffee' && d.angle % 3 < 1) {
        c.fillRect(-size, -size, size * 2, size * 2)
        c.strokeStyle = '#ffe957'
        c.strokeRect(size, 0, size, size * 0.66)
      } else {
        c.fillRect(-size, -size * 0.25, 2 * size, size * 0.5)
      }
      c.restore()
    }
    for (const l of this.labels) {
      c.save()
      const t = l.age
      c.translate(l.x, l.y)
      if (l.type === 'say') {
        c.translate(clamp(l.x, 158, 1280) - l.x, 0)
        c.font = '18px Rubik'
        const w = Math.min(308, c.measureText(l.text).width + 30)
        c.fillStyle = '#fff'
        c.strokeStyle = '#111631'
        c.lineWidth = 4
        c.beginPath()
        c.roundRect(-w / 2, -30, w, 39, 13)
        c.stroke()
        c.fill()
        c.beginPath()
        c.moveTo(-7, 6)
        c.lineTo(2, 21)
        c.lineTo(11, 6)
        c.fill()
        c.fillStyle = '#0c1337'
        c.textAlign = 'center'
        c.fillText(l.text, 0, -4, 280)
      } else if (l.type === 'points') {
        c.translate(0, -t * 106)
        c.rotate(l.n ? -0.18 : -0.056)
        c.globalAlpha = clamp(4 - 4 * t, 0, 1)
        const big = l.n,
          scale = this.reduced ? 1 : Math.min(1.22, 0.44 + t * 10) - 0.2 * Math.min(1, t * 4)
        c.scale(scale, scale)
        c.font = `${big ? 49 : 23}px 'Lilita One'`
        c.fillStyle = big ? '#ffe030' : '#c1ff34'
        c.strokeStyle = '#0c1026'
        c.lineJoin = 'round'
        c.lineWidth = big ? 10 : 6
        c.textAlign = 'center'
        c.strokeText(l.text, 0, 0, 330)
        c.fillText(l.text, 0, 0, 330)
      } else if (l.type === 'arc' && l.end) {
        const dx = l.end.x - l.x, dy = l.end.y - l.y
        const length = Math.hypot(dx, dy)
        c.rotate(Math.atan2(dy, dx))
        c.globalAlpha = 1 - t / 0.28
        c.beginPath()
        c.moveTo(0, 0)
        c.lineTo(length * 0.38, -8)
        c.lineTo(length * 0.55, 9)
        c.lineTo(length, 0)
        c.strokeStyle = '#2468cf'
        c.lineWidth = 8
        c.stroke()
        c.strokeStyle = '#eaffff'
        c.lineWidth = 3
        c.stroke()
      } else if (l.type === 'ring') {
        c.globalAlpha = Math.max(0, 1 - t * 2.2)
        c.beginPath()
        c.arc(0, 0, t * 2.4 * l.n, 0, 7)
        c.strokeStyle = l.text === 'cell' ? '#70ffcd' : '#fff192'
        c.lineWidth = 11
        c.stroke()
      } else if (l.type === 'cloud') {
        c.translate(0, -100)
        c.fillStyle = '#a484ef'
        for (let i = 0; i < 5; i++) {
          c.beginPath()
          c.arc((i - 2) * 39, -(i % 2) * 28, 40, 0, 7)
          c.fill()
        }
        c.fillStyle = '#fff91b'
        c.font = '62px Lilita One'
        c.fillText('ϟ ϟ ϟ', -66, 68)
      }
      c.restore()
    }
  }
}
