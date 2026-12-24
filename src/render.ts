import { anchor, floor, floorPads, pad } from './levels'
import { drawWorld } from './worlds'
import { drawProp, launcher } from './props'
import { speed, trajectory, type Simulation } from './physics'
import type { Effects } from './effects'
import type { Controls } from './input'
export function render(c: CanvasRenderingContext2D, s: Simulation, input: Controls, fx: Effects, dt: number) {
  fx.particleScale = s.progress.particleScale
  const still = s.progress.reduced,
    t = still ? 0 : s.time,
    { camera } = input
  camera.apply(c, s, dt, fx.shake)
  drawWorld(c, s.level.world, t, camera.x - 720, still)
  c.save()
  c.lineCap = 'round'
  for (const o of s.objects.values()) {
    const { x, y } = o.body.position
    if (o.mat === 'weight' && s.joints.some((j) => j.bodyB === o.body)) {
      c.beginPath()
      c.moveTo(o.origin.x, -500)
      c.lineTo(x, y)
      c.strokeStyle = '#0a1030'
      c.lineWidth = 10
      c.stroke()
      c.setLineDash([8, 10])
      c.strokeStyle = '#a0c4e7'
      c.lineWidth = 5
      c.stroke()
      c.setLineDash([])
    }
    if (o.mat === 'swing')
      for (const k of [-1, 1]) {
        c.strokeStyle = '#130e32'
        c.lineWidth = 6
        c.beginPath()
        c.moveTo(o.origin.x + k * o.w * 0.38, o.origin.y - 445)
        c.lineTo(x + k * o.w * 0.38, y)
        c.stroke()
        c.strokeStyle = '#f7aa5c'
        c.lineWidth = 2
        c.stroke()
      }
    if (o.mat === 'lift') {
      c.fillStyle = '#52edff'
      c.fillRect(x - o.w * 0.32, y + 13, o.w * 0.64, 4 + Math.sin(t * 20) * 2)
    }
    if (y + o.h / 2 > floor - 12) {
      c.fillStyle = '#09052266'
      c.beginPath()
      c.ellipse(x, floor + 2, o.w * 0.69, 8, 0, 0, 7)
      c.fill()
    }
  }
  const strip = floorPads[s.level.world]
  if (strip) {
    const center = (pad.left + pad.right) / 2
    c.fillStyle = '#0c1337'
    c.fillRect(pad.left, floor, pad.right - pad.left, 32)
    c.fillStyle = strip.color
    c.fillRect(pad.left, floor, pad.right - pad.left, 5)
    c.font = '16px "Lilita One", sans-serif'
    c.textAlign = 'center'
    c.fillText(strip.name, center, floor + 24, 124)
    for (const side of [-1, 1]) {
      c.save()
      c.translate(center + side * 89, floor + 18)
      c.rotate(-Math.atan2(strip.lift, strip.boost))
      c.strokeStyle = strip.color
      c.lineWidth = 3
      c.beginPath()
      c.moveTo(-4, -6)
      c.lineTo(3, 0)
      c.lineTo(-4, 6)
      c.stroke()
      c.restore()
    }
  } else if (s.level.world === 1) {
    const g = c.createLinearGradient(0, floor, 0, floor + 68)
    g.addColorStop(0, '#12e8ff')
    g.addColorStop(1, '#1553ba00')
    c.beginPath()
    for (let x = pad.left; x <= pad.right; x += 2) c.lineTo(x, floor + 5 * Math.sin(x * 0.13 + 4 * t))
    c.lineWidth = 4
    c.strokeStyle = '#a5faff'
    c.stroke()
    c.lineTo(pad.right, floor + 70)
    c.lineTo(pad.left, floor + 70)
    c.fillStyle = g
    c.fill()
  }
  launcher(c, s, t, input.pull)
  if (input.aiming && s.progress.assist && input.power > 3) {
    const velocity = speed(input.angle, input.power)
    for (let n = 6 + ((t * 15) % 4); n < 195; n += 4) {
      const { x, y } = trajectory(velocity, n, s.gravity)
      if (y > floor - 20 || x > 1460) break
      c.beginPath()
      c.arc(x, y, n % 12 < 4 ? 5.7 : 4.5, 0, 7)
      c.lineWidth = 2.5
      c.strokeStyle = '#0b103a'
      c.stroke()
      c.fillStyle = n < 75 ? '#fff' : '#a3ff28'
      c.fill()
    }
  }
  if (s.phase === 'ready' && !input.aiming && !s.used && s.index === 0 && !s.sandbox) {
    c.save()
    c.translate(anchor.x - 15, anchor.y - 91 + 5 * Math.sin(t * 4))
    c.strokeStyle = '#10112c'
    c.lineWidth = 7
    c.fillStyle = '#fff023'
    c.beginPath()
    c.moveTo(-85, 0)
    c.lineTo(-58, -26)
    c.lineTo(-58, -12)
    c.lineTo(22, -12)
    c.lineTo(22, 12)
    c.lineTo(-58, 12)
    c.lineTo(-58, 26)
    c.closePath()
    c.stroke()
    c.fill()
    c.restore()
  }
  for (const o of s.objects.values()) {
    if (o.mat === 'hero' && o.body.speed > 6 && !still && fx.particleScale > 0) {
      const { x, y } = o.body.position,
        v = o.body.velocity
      c.save()
      c.translate(x, y)
      c.rotate(Math.atan2(v.y, v.x))
      const trails = Math.round(2 * fx.particleScale)
      for (let i = -trails; i <= trails; i++) {
        const L = (7 - 1.6 * Math.abs(i)) * o.body.speed,
          grad = c.createLinearGradient(-L, 0, 0, 0)
        grad.addColorStop(0, '#28ffe400')
        grad.addColorStop(1, s.usedPower ? '#ffdc29' : '#00eaff')
        c.fillStyle = grad
        c.fillRect(-L, 10 * i - 3, L, 7)
      }
      if (s.hero === 0 && s.usedPower) {
        const count = Math.round(4 * fx.particleScale)
        for (let i = 0; i < count; i++) {
          const u = (i / count + t * 2) % 1
          c.save()
          c.translate(-38 - u * 165, Math.sin(i * 5 + t * 12) * 20)
          c.rotate(i + t * 7)
          c.globalAlpha = 1 - u
          c.strokeStyle = '#ffcc00'
          c.lineWidth = 3
          c.strokeRect(4, -4, 6, 7)
          c.fillStyle = '#ffe333'
          c.fillRect(-7, -7, 14, 15)
          c.fillStyle = '#763326'
          c.fillRect(-6, -7, 12, 3)
          c.restore()
        }
      }
      c.restore()
    }
    drawProp(c, o, s, t)
  }
  fx.draw(c)
  c.restore()
}
