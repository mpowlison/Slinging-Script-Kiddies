import { actor } from './cast'
import { heroSkin } from './roster'
import type { Entity, Simulation } from './physics'
import type { Material } from './levels'
import { anchor, floor } from './levels'
import { fuseTicks, sprayRadius, ventHeight, ventRadius } from './materials'
type C = CanvasRenderingContext2D
const ink = '#10132f'
function rect(
  c: C,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string | CanvasGradient,
  r = 4,
  stroke = 3,
) {
  c.beginPath()
  c.roundRect(x, y, w, h, r)
  c.fillStyle = color
  c.fill()
  if (stroke) {
    c.lineWidth = stroke
    c.strokeStyle = ink
    c.stroke()
  }
}
function beam(c: C, x: number, y: number, X: number, Y: number, color: string, w: number) {
  c.strokeStyle = color
  c.lineWidth = w
  c.beginPath()
  c.moveTo(x, y)
  c.lineTo(X, Y)
  c.stroke()
}
function disc(c: C, x: number, y: number, r: number, color: string | CanvasGradient, stroke = 3) {
  c.beginPath()
  c.arc(x, y, r, 0, Math.PI * 2)
  c.fillStyle = color
  c.fill()
  if (stroke) {
    c.strokeStyle = ink
    c.lineWidth = stroke
    c.stroke()
  }
}
function print(c: C, text: string, x: number, y: number, size: number, color = '#fff', width = 240) {
  c.fillStyle = color
  c.font = `${size}px 'Lilita One', sans-serif`
  c.textAlign = 'center'
  c.fillText(text, x, y, width)
}
function gloss(c: C, y: number, h: number, ...colors: string[]) {
  const g = c.createLinearGradient(0, y, 0, y + h)
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color))
  return g
}
const tones: Partial<Record<Material, string[]>> = {
  box: ['#ffe9a0', '#f1ac50', '#c1692a'],
  wood: ['#ffca72', '#c87130', '#873745'],
  glass: ['#d1ffff', '#55f5ff', '#268cf9'],
  metal: ['#dae6ff', '#8990ba', '#515486'],
  shield: ['#ffecff', '#ff44d5', '#7728fb'],
  lift: ['#adf7ff', '#409dfc', '#404696'],
  swing: ['#ffdf8d', '#d87623', '#a73427'],
}
export function duck(c: C, x: number, y: number, w: number, t: number) {
  c.save()
  c.translate(x, y)
  c.scale(w / 44, w / 44)
  c.rotate(0.07 * Math.sin(t * 5))
  disc(c, 2, 7, 13, '#ffaf12')
  rect(c, -19, 1, 32, 16, '#ffcf14', 10, 2)
  disc(c, 6, -5, 11, '#ffe851', 2)
  rect(c, 13, -5, 10, 6, '#ff8607', 3, 1)
  disc(c, 8, -7, 2, ink, 0)
  beam(c, -4, -12, 6, -18, ink, 4)
  disc(c, -4, -4, 6, '#575289')
  disc(c, -4, -5, 3, 'cyan', 0)
  c.restore()
}
function plank(c: C, o: Entity, s: Simulation) {
  const { mat, w, h } = o,
    a = -w / 2,
    b = -h / 2,
    cols = tones[mat]!
  c.save()
  if (mat === 'glass') c.globalAlpha = 0.86
  if (mat === 'shield') {
    c.shadowBlur = 13
    c.shadowColor = '#ff00fb'
    c.globalAlpha = 0.76 + 0.16 * Math.sin(s.time * 8)
  }
  rect(c, a, b, w, h, gloss(c, b, h, ...cols), 3, 3)
  if (w < h) c.rotate(-Math.PI / 2)
  const W = Math.max(w, h),
    H = Math.min(w, h),
    x = -W / 2,
    y = -H / 2
  beam(c, x + 4, y + 3, -x - 4, y + 3, '#fffcdb94', 2)
  if (mat === 'wood') {
    for (let i = 0; i < 3; i++)
      beam(c, x + 10 + i * 14, -4 + i * 4, -x - 26 - i * 12, -6 + i * 4, '#87362c80', 2)
    for (const dx of [x + 8, -x - 8]) disc(c, dx, 0, 3.4, '#efb989', 1.8)
  } else if (mat === 'box') {
    rect(c, x + 2, -5, W - 4, 10, '#ffe698ab', 0, 0)
    rect(c, -7, y + 2, 14, H - 4, '#ffdc8f', 0, 0)
    if (H > 35) {
      rect(c, 8, 1, 17, 19, '#fff9ba', 2, 0)
      for (let i = 0; i < 4; i++) beam(c, 11 + i * 3, 5, 11 + i * 3, 13, ink, (i % 2) + 1)
      print(c, '↑↑', -18, 18, 15, '#6a3d24')
    } else for (const dx of [x + 11, -x - 11]) beam(c, dx, y + 2, dx, -y - 2, '#9b572c', 3)
  } else if (mat === 'glass') {
    for (const dx of [x + 15, x + 25, -x - 27]) beam(c, dx - 5, -y - 3, dx + 5, y + 4, '#ffffffae', 5)
  } else {
    rect(c, x + 5, y + 4, W - 10, H - 8, mat === 'shield' ? '#8e34b7' : ink, 2, 0)
    for (let dx = x + 11; dx < -x - 7; dx += 12)
      beam(
        c,
        dx - 2,
        3,
        dx + 2,
        -3,
        mat === 'shield' ? '#ffbdfc' : mat === 'metal' ? '#899bc4' : '#ffb811',
        5,
      )
  }
  c.restore()
}
// Shared 80-pixel artwork for the workshop and the simulated devices.
export function drawDevice(c: C, mat: Material, t: number, charge = 0) {
  const mint = '#70ffcd', blue = '#73ecff', gold = '#ffca43'
  const steel = gloss(c, -20, 40, '#edfcff', '#92b5ee', '#536296')
  c.lineCap = 'round'
  switch (mat) {
    case 'officeChair':
      beam(c, 0, 9, 0, 29, ink, 11)
      beam(c, 0, 10, 0, 27, '#bad4ff', 5)
      beam(c, -27, 28, 27, 28, ink, 7)
      for (const x of [-26, 0, 26]) disc(c, x, 33, 5, '#90a7dd')
      rect(c, -36, -38, 22, 49, gloss(c, -38, 46, '#f297ff', '#8533dc'), 9)
      beam(c, -29, -29, -29, -11, '#ffcbff', 4)
      rect(c, -32, -3, 68, 17, '#a050fa', 8)
      beam(c, 14, -1, 14, -14, ink, 6)
      rect(c, 2, -19, 25, 7, '#5666a8')
      break
    case 'phone':
      rect(c, -38, -17, 76, 34, steel, 15)
      for (const side of [-1, 1]) {
        disc(c, side * 25, 0, 8, ink)
        for (let j = -1; j <= 1; j++) disc(c, side * 25 + j * 4, 0, 1.3, '#9eabd8', 0)
      }
      rect(c, -15, -18, 30, 36, '#364374', 6)
      rect(c, -10, -12, 20, 10, mint, 2, 2)
      for (const x of [-7, 0, 7]) disc(c, x, 7, 3, x ? '#daeaff' : '#ff5371', 0)
      break
    case 'sprinkler':
      rect(c, -38, -18, 76, 14, steel)
      rect(c, -14, -6, 28, 18, '#298ff7')
      rect(c, -28, 7, 56, 10, blue, 5)
      for (let x = -20; x <= 20; x += 10) disc(c, x, 13, 2, ink, 0)
      disc(c, 0, 0, 6, blue, 2)
      break
    case 'shredder':
      rect(c, -37, -33, 74, 71, gloss(c, -30, 65, '#ff8c59', '#c92558'), 9)
      rect(c, -38, -38, 76, 22, ink)
      for (let x = -28; x <= 28; x += 14) {
        disc(c, x, -28, 7, steel, 1)
        beam(c, x, -28, x + 5 * Math.sin(t * 12), -28 + 5 * Math.cos(t * 12), ink, 3)
      }
      rect(c, -26, -8, 52, 36, '#421b46')
      for (let x = -20; x <= 20; x += 8) beam(c, x, -4, x + 3, 13 + 8 * Math.cos(x), '#fff9d7', 4)
      disc(c, 28, -13, 4, gold, 1)
      break
    case 'ac':
      rect(c, -38, -18, 76, 36, steel, 7)
      for (let y = -10; y <= 10; y += 10) beam(c, -29, y, 6, y, ink, 5)
      disc(c, 23, 0, 12, '#347bbc', 2)
      for (let i = 0; i < 3; i++) {
        const a = t * 7 + i * Math.PI * 2 / 3
        beam(c, 23, 0, 23 + Math.cos(a) * 8, Math.sin(a) * 8, blue, 5)
      }
      break
    case 'ups': {
      const lamp = charge ? '#ff534a' : mint
      rect(c, -38, -38, 76, 76, gloss(c, -38, 76, '#8aa2ce', '#34335a'), 9)
      rect(c, -29, -29, 58, 58, ink, 5)
      print(c, 'UPS', 0, 3, 23, charge ? lamp : gold)
      for (let i = 0; i < 5; i++) rect(c, -23 + 10 * i, 11, 7, 11, i < (charge || 1) * 5 ? lamp : '#4c375a', 1, 0)
      beam(c, -19, -21, 19, -21, lamp, 3)
      break
    }
  }
}
function field(c: C, o: Entity, t: number) {
  const up = o.mat === 'ac', radius = up ? ventRadius : sprayRadius
  const h = (up ? ventHeight : floor - o.body.position.y) - o.h / 2
  if (h <= 0) return
  c.save()
  if (up) c.scale(1, -1)
  c.translate(0, o.h / 2)
  c.fillStyle = gloss(c, 0, h, '#68eeff36', '#54e9ff09')
  c.fillRect(-radius, 0, radius * 2, h)

  if (!up) beam(c, -radius, h, radius, h, '#68eeff', 5)
  for (let i = 0; i < (up ? 9 : 36); i++) {
    const x = radius * Math.sin(i * 13), y = h * ((i * 0.618 + t * (up ? 1.1 : 0.7)) % 1)
    const tip = Math.min(h, y + (up ? 24 : 6))
    beam(c, x, y, x, tip, '#a9faffaa', up ? 3 : 2)
    if (up) for (const sign of [-1, 1]) beam(c, x, tip, x + sign * 6, tip - 7, '#a9faffaa', 3)
  }
  c.restore()
}
export function drawProp(c: C, o: Entity, s: Simulation, t: number) {
  const { mat, w, h, body, skin } = o,
    { x, y } = body.position,
    a = -w / 2,
    b = -h / 2
  if (mat === 'ground') {
    c.save()
    for (const link of s.cables) {
      const p = link.a.body.position, q = link.b.body.position
      beam(c, p.x, p.y, q.x, q.y, ink, 8)
      beam(c, p.x, p.y, q.x, q.y, '#70ffcd', 4)
    }
    c.restore()
    return
  }
  c.save()
  c.translate(x, y)
  c.rotate(body.angle)
  c.lineCap = 'round'
  if (tones[mat]) plank(c, o, s)
  else
    switch (mat) {
      case 'officeChair':
      case 'phone':
      case 'sprinkler':
      case 'shredder':
      case 'ac':
      case 'ups': {
        if (mat === 'sprinkler' || mat === 'ac') field(c, o, t)
        c.save()
        c.scale(w / 80, h / (mat === 'phone' || mat === 'sprinkler' || mat === 'ac' ? 40 : 80))
        drawDevice(c, mat, t, o.fuse ? (o.fuse - s.ticks) / fuseTicks : 0)
        c.restore()
        break
      }
      case 'cell': {
        rect(c, a, b, w, h, gloss(c, b, h, '#ade5fa', '#5371a8', '#392966'), 9, 4)
        rect(c, a + 6, b + 6, w - 12, h - 12, ink, 6, 1)
        const charge = '#70ffcd'
        for (const side of [-1, 1])
          for (let i = -1; i <= 1; i++)
            rect(c, side * (w / 2 - 12) - 2, i * 11 - 4, 4, 8, charge, 1, 0)
        disc(c, 0, 0, 15 + Math.sin(4 * t), '#147677', 0)
        c.fillStyle = charge
        c.beginPath()
        c.moveTo(7, -19)
        c.lineTo(-11, 3)
        c.lineTo(-1, 3)
        c.lineTo(-6, 19)
        c.lineTo(11, -4)
        c.lineTo(1, -4)
        c.fill()
        break
      }
      case 'weight': {
        disc(c, 0, 0, w / 2, '#6274a7', 5)
        disc(c, 0, 0, w * 0.41, '#11112d')
        const falling = body.velocity.y > 8
        disc(c, 0, 0, w * 0.29, falling ? '#f73723' : gloss(c, b, h, '#ffcf24', '#ff5635', '#e50b67'), 2)
        print(c, '!', 0, 14, 42)
        for (let i = 0; i < 8; i++) {
          c.rotate(Math.PI / 4)
          disc(c, 0, -w * 0.44, falling ? 4 : 2.6, falling ? '#ffe34e' : '#adffff', 0)
        }
        break
      }
      case 'gable': {
        c.beginPath()
        for (const v of body.vertices) {
          const dx = v.x - x,
            dy = v.y - y
          c.lineTo(
            dx * Math.cos(body.angle) + dy * Math.sin(body.angle),
            dy * Math.cos(body.angle) - dx * Math.sin(body.angle),
          )
        }
        c.closePath()
        c.fillStyle = gloss(c, b, h, '#ffbe46', '#fb6034', '#9e2744')
        c.strokeStyle = ink
        c.lineWidth = 4
        c.fill()
        c.stroke()
        rect(c, -w * 0.19, -24, w * 0.38, 41, '#221740', 9, 3)
        for (const side of [-1, 1]) beam(c, side * 8, -1, side * 22, -11, '#ff365e', 9)
        beam(c, a + 24, 16, -a - 24, 16, '#ffcc56', 4)
        break
      }
      case 'enemy': {
        const target = s.projectile?.body.position
        const danger = (target && Math.hypot(target.x - x, target.y - y) < 247) || body.speed > 1
        const mood =
          s.phase === 'lost'
            ? 'won'
            : s.time - o.hit < 0.2
              ? 'hit'
              : danger
                ? 'panic'
                : s.score.missed
                  ? 'smug'
                  : 'idle'
        const orbital = s.level.world === 6
        if (orbital) disc(c, 0, 0, w * 0.56, '#70ffcd', 4)
        actor(c, orbital ? 7 : skin, 0, 0, w * (orbital ? 1.05 : 1.22), t + x * 0.008, mood)
        if (orbital) {
          disc(c, 0, 0, w * 0.5, '#53deff29', 2)
          beam(c, -w * 0.31, -h * 0.24, -w * 0.19, -h * 0.34, '#e4ffff', 4)
        }
        if (o.boss) {
          c.save()
          c.rotate(-body.angle)
          const armed = !s.bossTriggered && s.bossAction
          rect(c, -62, b - 33, 124, 23, armed ? '#932056' : '#37335d', 8, 3)
          print(c, armed || 'BOSS', 0, b - 18, 14, '#fff', 112)
          beam(c, -54, b - 12, -54 + 108 * o.hp / o.max, b - 12, '#ffdc59', 3)
          c.restore()
        }
        if (danger) {
          print(c, '!', w / 2, b, 25, '#fff522')
          disc(c, w / 2 - 4, b + 12, 3, '#3efcff', 1)
        }
        break
      }
      case 'hero': {
        actor(c, heroSkin(skin), 0, 0, w * 1.38, t, s.time - s.lastImpact < 0.19 ? 'hit' : 'fly', 0, s.progress.costume)
        break
      }
      case 'rack': {
        rect(c, a, b, w, h, gloss(c, b, h, '#92a9ef', '#44437d', '#343760'))
        for (let i = 0; i < 5; i++) {
          const Y = b + 5 + (i * (h - 20)) / 5
          rect(c, a + 4, Y, w - 8, 13, '#101732', 2, 1)
          for (let k = 0; k < 3; k++) rect(c, a + 7 + 4 * k, Y + 3, 2, 7, '#47588d', 0, 0)
          disc(c, -a - 9, Y + 6, 2.4, Math.sin(t * 5 + i) > 0.1 ? '#60f700' : '#ff487e', 0)
        }
        print(c, w > 40 ? 'PROD-FINAL-FINAL-REAL' : 'DO NOT TOUCH', 0, -b - 5, 9, '#ffe66c', w - 5)
        disc(c, 0, 0, 10, '#ffda52', 2)
        print(c, 'ϟ', 0, 6, 17, ink)
        break
      }
      case 'duck':
      case 'giant':
        duck(c, 0, 0, w, t)
        break
      case 'buoy':
        disc(c, 0, 0, w / 2, '#f6385c', 5)
        disc(c, 0, 0, 20, '#fff8ce', 1)
        disc(c, 0, 0, 10, '#5145b2')
        for (let i = 0; i < 4; i++) {
          c.rotate(Math.PI / 2)
          rect(c, -6, -32, 12, 13, '#fffacc', 1, 0)
        }
        break
      case 'data':
        rect(c, a, b, w, h, '#20e5e9')
        rect(c, a + 5, b + 6, w - 10, h - 12, '#143575')
        rect(c, -12, -17, 24, 18, '#79faff', 2, 0)
        rect(c, -5, -16, 10, 6, ink, 1, 0)
        print(c, 'DATA', 0, 17, 13, '#c1ffff')
        break
      case 'coffee':
      case 'vendor': {
        c.scale(w / 58, h / 78)
        rect(c, -29, -39, 58, 78, gloss(c, -39, 78, '#ffb13c', '#fa5743', '#8c2543'))
        rect(c, -25, -35, 50, 16, '#271935')
        print(c, mat === 'coffee' ? 'COFFEE' : 'SNACKS', 0, -23, 12, '#fff886')
        rect(c, -21, -15, 30, 40, ink)
        disc(c, 17, -4, 7, '#ffbc19')
        disc(c, 17, -5, 4, '#ff3730', 0)
        rect(c, -16, 5, 19, 16, '#fff9ce', 4, 1)
        beam(c, -7, -10, -7, 6, '#bf7142', 4)
        print(c, 'PROBABLY FINE', 0, 35, 8, '#fff8b5', 48)
        break
      }
      case 'printer':
        rect(c, -27, b, 54, 32, '#fffbe5')
        rect(c, a, b + 14, w, h - 14, gloss(c, b, h, '#eaeafa', '#788bbd'))
        rect(c, -33, -11, 65, 14, ink)
        print(c, 'PC LOAD LETTER', 0, 0, 9, '#9aff0d', 63)
        rect(c, -33, 9, 66, 16, '#181839')
        rect(c, -25, 13, 50, 9, '#fff', 1, 0)
        break
      case 'paper':
        rect(c, a, b, w, h, '#fffcec', 2, 1)
        print(c, 'AUDIT', 0, 3, 7, '#d31b50')
        break
      case 'chair':
        rect(c, -24, -29, 13, 46, '#a838fa')
        rect(c, -23, 3, 50, 13, '#6436c6')
        beam(c, 0, 17, 0, 30, ink, 8)
        beam(c, -20, 28, 20, 28, ink, 6)
        break
    }
  if (o.hp < o.max) {
    beam(c, a, 0, 2, 6, ink, 2)
    beam(c, 2, 6, -5, -6, ink, 2)
    beam(c, -5, -6, -a, 4, ink, 2)
  }
  c.restore()
}
export function launcher(c: C, s: Simulation, t: number, pull: { x: number; y: number }) {
  c.save()
  c.translate(anchor.x, anchor.y)
  c.lineCap = 'round'
  // Hydraulic base and induction coils
  c.fillStyle = '#08051d8c'
  c.beginPath()
  c.ellipse(-7, 149, 143, 13, 0, 0, 7)
  c.fill()
  for (const dx of [-83, 74]) {
    disc(c, dx, 129, 21, ink)
    disc(c, dx, 129, 14, '#475992')
    disc(c, dx, 129, 7, 'cyan')
  }
  rect(c, -116, 86, 216, 39, gloss(c, 86, 39, '#657fb3', '#34375f', '#101224'), 9, 5)
  for (let i = 0; i < 6; i++) beam(c, 26 + i * 12, 115, 32 + i * 12, 93, i % 2 ? '#ffcb28' : ink, 9)
  rect(c, -105, 94, 118, 23, ink)
  print(c, 'ELS  3000', -45, 112, 20, '#86faff')
  c.beginPath()
  c.moveTo(-62, 103)
  c.bezierCurveTo(-186, 102, -115, -6, -73, 16)
  c.lineWidth = 13
  c.strokeStyle = ink
  c.stroke()
  c.lineWidth = 3
  c.strokeStyle = '#af48ff'
  c.stroke()
  for (const dx of [-58, 59]) {
    beam(c, 0, 83, dx, 13, ink, 42)
    beam(c, 0, 83, dx, 13, '#596fa6', 30)
    for (let i = 0; i < 4; i++) {
      const x = dx * (1 - i * 0.2),
        y = 14 + i * 14
      beam(c, x - 15, y - Math.sign(dx) * 10, x + 15, y + Math.sign(dx) * 10, ink, 14)
      beam(c, x - 15, y - Math.sign(dx) * 10, x + 15, y + Math.sign(dx) * 10, '#13e7ff', 6)
    }
    disc(c, dx, 9, 22, '#263464', 5)
    disc(c, dx, 9, 14, '#00cbff')
    disc(c, dx, 9, 7, '#d6ffff', 0)
    if (s.phase === 'ready') {
      beam(c, dx, 9, pull.x, pull.y, ink, 11)
      beam(c, dx, 9, pull.x, pull.y, '#5efffb', 6)
    }
  }
  disc(c, 0, 77, 29, '#32385e')
  disc(c, 0, 77, 20, '#ff9745')
  disc(c, 0, 76, 15, '#fe265e')
  disc(c, -5, 71, 5, '#ff9989', 0)
  if (s.phase === 'ready') {
    const aim = Math.hypot(pull.x, pull.y)
    c.translate(pull.x, pull.y)
    c.scale(1 + aim * 0.001, 1 - aim * 0.00085)
    actor(c, heroSkin(s.hero), 0, -5, 103, t, aim ? 'aim' : 'idle', -aim * 0.0017, s.progress.costume)
  }
  c.restore()
}
