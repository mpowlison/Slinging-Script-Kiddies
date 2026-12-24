export type Mood = 'idle' | 'aim' | 'fly' | 'hit' | 'won' | 'panic' | 'smug'

const INK = '#11152e'
const BLACK = '#090f22'
const WHITE = '#fffdf2'
const ICE = '#d6f7ff'
const CYAN = '#38ecff'
const GOLD = '#ffcb36'
const ORANGE = '#f47724'
const RED = '#ff4056'
const LIME = '#a2ff39'
const { sin, cos, PI } = Math

type Paint = string | CanvasGradient

// Only fixed artwork goes in this cache. Animation moves the drawing frame,
// never the control points, so the cache doesn't grow with playback time.
const paths = new Map<string, Path2D>()
function contour(d: string): Path2D {
  let path = paths.get(d)
  if (!path) {
    path = new Path2D(d)
    paths.set(d, path)
  }
  return path
}

class Pen {
  readonly c: CanvasRenderingContext2D

  constructor(c: CanvasRenderingContext2D) {
    this.c = c
  }

  push(x = 0, y = 0, turn = 0, sx = 1, sy = sx) {
    this.c.save()
    this.c.translate(x, y)
    if (turn) this.c.rotate(turn)
    if (sx !== 1 || sy !== 1) this.c.scale(sx, sy)
  }

  pop() { this.c.restore() }

  fade(top: number, bottom: number, a: string, b: string): CanvasGradient {
    const g = this.c.createLinearGradient(0, top, 0, bottom)
    g.addColorStop(0, a)
    g.addColorStop(1, b)
    return g
  }

  paint(path: Path2D, fill: Paint, width: number, edge: Paint) {
    this.c.fillStyle = fill
    this.c.fill(path)
    if (width) {
      this.c.lineWidth = width
      this.c.strokeStyle = edge
      this.c.stroke(path)
    }
  }

  shape(d: string, fill: Paint, width = 0, edge: Paint = INK) {
    this.paint(contour(d), fill, width, edge)
  }

  line(d: string, color: Paint = INK, width = 4) {
    this.c.lineWidth = width
    this.c.strokeStyle = color
    this.c.stroke(contour(d))
  }

  oval(x: number, y: number, rx: number, ry: number, fill: Paint, width = 0, turn = 0, edge: Paint = INK) {
    const path = new Path2D()
    path.ellipse(x, y, rx, ry, turn, 0, PI * 2)
    this.paint(path, fill, width, edge)
  }

  box(x: number, y: number, w: number, h: number, r: number, fill: Paint, width = 0, edge: Paint = INK) {
    const path = new Path2D()
    path.roundRect(x, y, w, h, r)
    this.paint(path, fill, width, edge)
  }
}

type Palette = { skin: string; shade: string; coat: string; fold: string }
const colors: Palette[] = [
  { skin: '#ffe0c4', shade: '#f2987e', coat: '#9655ff', fold: '#512898' },
  { skin: '#c47349', shade: '#813845', coat: '#159caa', fold: '#1c4667' },
  { skin: '#ffbe83', shade: '#d46b50', coat: '#41405a', fold: '#201f38' },
  { skin: '#ffceb8', shade: '#d8758e', coat: '#58409d', fold: '#29265c' },
  { skin: '#ffcf99', shade: '#db805f', coat: '#e8faff', fold: '#7ba4d8' },
  { skin: '#d88a5c', shade: '#98414b', coat: '#23ccac', fold: '#08708b' },
  { skin: '#ffca94', shade: '#e58168', coat: '#ffca36', fold: '#ed7026' },
  { skin: '#191735', shade: '#080e21', coat: '#9040ed', fold: '#451888' },
  { skin: '#e8a268', shade: '#af5241', coat: '#c29347', fold: '#745038' },
  { skin: '#dceaf6', shade: '#758bb1', coat: '#6186bb', fold: '#303957' },
  { skin: '#a95b42', shade: '#632939', coat: '#e83150', fold: '#7d1943' },
  { skin: '#f7a663', shade: '#bf5345', coat: '#16c5db', fold: '#11609c' },
  { skin: '#302046', shade: '#0c0e24', coat: '#593086', fold: '#23173e' },
]
// Keep the doctor independent of the reserved enemy slot at 13.
colors[14] = { skin: '#fff583', shade: '#ffad18', coat: '#42cfc2', fold: '#157784' }

function glint(p: Pen, x: number, y: number, r: number, tint = WHITE) {
  p.push(x, y, 0, r / 10)
  p.shape('M0 -12 Q1 -2 9 0 Q1 2 0 12 Q-1 2 -9 0 Q-1 -2 0 -12Z', tint)
  p.pop()
}

function bolt(p: Pen, x: number, y: number, scale: number, color: string, edge = 0) {
  p.push(x, y, 0, scale)
  p.shape('M-2 -14 H10 L2 -3 H10 L-7 15 L-3 3 H-11Z', color, edge)
  p.pop()
}

function skull(p: Pen, x: number, y: number, size: number, color: string) {
  p.push(x, y, 0, size)
  p.shape('M-8 5 Q-15 3 -14 -5 C-13 -19 13 -19 14 -5 Q15 3 8 5 V11 H-8Z', color, 2.5)
  p.oval(-6, -2, 4.5, 3.8, INK, 0, 0.35)
  p.oval(6, -2, 4.5, 3.8, INK, 0, -0.35)
  p.line('M-3 9 V12 M3 9 V12', INK, 2)
  p.pop()
}

function diamond(p: Pen, x: number, y: number, scale: number) {
  p.push(x, y, 0, scale)
  p.shape('M-17 -4 L-10 -12 H10 L17 -4 L0 15Z', CYAN, 4)
  p.shape('M-15 -4 H15 L0 12Z', '#3980ec')
  p.shape('M-7 -4 L0 -11 L7 -4 L0 12Z', '#91faff')
  p.line('M-12 -5 H11 M-8 -6 L-5 -10', WHITE, 2.5)
  p.pop()
}

// Rolling chassis. The seat, casters and exhaust stay together when the rider leans.
function chair(p: Pen, id: number, t: number, m: Mood) {
  const trim = id === 4 ? '#5a9cff' : colors[id].coat
  p.shape('M-43 54 Q-65 48 -70 4 Q-73 -15 -58 -16 L-42 -13 Q-34 -10 -33 4 L-27 43Z', '#283359', 6)
  p.line('M-62 0 Q-59 27 -48 36', '#6075a6', 5)
  p.box(-13, 59, 19, 21, 5, '#93adcc', 5)
  p.line('M-36 84 L-5 74 L28 84', INK, 12)
  p.line('M-35 82 L-5 73 L27 82', '#667da6', 4)
  for (const x of [-36, 28]) {
    p.oval(x, 84, 11, 11, BLACK)
    p.oval(x, 84, 6, 6, '#718ab1')
    p.oval(x + 1, 83, 3, 3, ICE)
  }
  p.shape('M-51 46 H28 Q43 47 40 59 Q39 68 26 68 H-34 Q-52 68 -51 46Z', '#344569', 6)
  p.line('M-32 61 H20', trim, 4)
  const kick = m === 'won' ? -0.42 : m === 'fly' ? -0.26 : m === 'panic' ? sin(t * 5) * 0.28 : 0.03 * sin(t)
  p.push(13, 53, kick)
  p.shape('M-9 -8 Q4 -19 24 -8 L40 1 L33 16 L-6 11Z', '#323154', 5)
  p.shape('M26 -3 Q32 -14 41 -10 Q53 -4 55 10 Q55 17 46 18 L24 16 Q19 12 26 -3Z', trim, 5)
  p.shape('M24 8 L51 7 Q56 17 44 17 H25 Q21 15 24 8Z', WHITE, 3.5)
  p.line('M32 -3 L37 -6 M37 2 L43 -1', WHITE, 3)
  p.pop()

  const thrust = m === 'fly' ? 0.9 : m === 'aim' ? 0.82 : 0.62
  p.push(-68, 44, 0.1 + sin(4 * t) * 0.07, thrust + 0.06 * sin(t * 9), thrust + 0.32 + 0.1 * cos(t * 6))
  p.shape('M2 -10 Q-10 -14 -24 -7 L-17 -4 L-31 1 L-16 5 L-21 10 Q-8 13 2 8Z', '#ff553a', 3.5)
  p.shape('M2 -6 Q-8 -6 -21 1 Q-9 1 -4 6 L2 5Z', '#ffdf42')
  p.oval(-3, 0, 7, 3, WHITE)
  p.pop()
  p.shape('M-59 36 L-72 30 L-72 58 L-57 52Z', '#65749c', 5)
  p.box(-62, 30, 36, 28, 11, p.fade(30, 57, ICE, '#667eaa'), 5)
  p.line('M-53 34 V54', '#384672', 5)
  p.oval(-39, 44, 7, 7, CYAN, 3)
  p.oval(-38, 42, 3, 2, WHITE)
}

function monitors(p: Pen, t: number) {
  p.shape('M-69 54 L-64 -37 L0 -68 L64 -37 L69 54 L42 81 H-44Z', '#302148', 6)
  for (const side of [-1, 1, 0]) {
    p.push(side * 61, side ? -41 : -74, side * 0.24, side ? 0.76 : 1)
    p.box(-33, -21, 66, 44, 6, '#525278', 5)
    p.box(-28, -16, 56, 32, 3, BLACK, 3)
    p.line('M-24 -12 H22 M-24 -5 H22 M-24 2 H22 M-24 9 H22', '#1b3550', 2)
    if (side) {
      p.line('M-20 -8 H-9 M-3 -8 H12 M-16 -1 H1 M-17 6 H-4 M4 6 H18', side < 0 ? CYAN : '#ff4fa1', 3)
      if (sin(t * 3) * side > 0) p.box(6, -3, 8, 4, 1, WHITE)
    } else {
      skull(p, 0, -1, 0.94, '#ff376d')
    }
    p.line('M18 19 H25', LIME, 2.5)
    p.pop()
  }
  p.shape('M-33 76 Q-76 76 -87 39 L-67 39 Q-85 18 -87 -17 Q-47 -3 -32 15 H34 Q55 0 86 -16 Q84 16 69 38 L84 38 Q73 72 33 79Z', '#67218c', 6)
  p.shape('M-80 -9 L-34 13 L-33 53 Q-55 29 -80 -9 M79 -8 L36 14 L32 55Z', '#d32264')
  p.line('M-77 -8 L-55 5 M77 -8 L55 5', '#ff6f92', 4)
}

function villainBase(p: Pen, id: number, t: number) {
  if (id === 12) monitors(p, t)
  if (id === 10) {
    p.shape('M-18 12 Q-67 5 -78 42 L-64 39 L-72 59 Q-41 66 -3 46Z', '#8c1d43', 5)
    p.line('M-65 50 Q-52 44 -48 33', GOLD, 3)
  }
  p.box(-34, 46, 68, 34, 13, '#252344', 5)
  for (const side of [-1, 1]) {
    p.push(side * 24, 81, side * 0.07)
    p.box(-19, -11, 40, 23, 10, id === 9 ? '#637399' : '#202039', 5)
    p.line('M-11 5 H13', id === 7 ? (side < 0 ? '#ff46bb' : CYAN) : '#8990ae', 4)
    p.line('M-5 -5 H4', WHITE, 3)
    p.pop()
  }
}

function torso(p: Pen, id: number) {
  const { coat, fold } = colors[id]
  const hoodie = id === 0 || id === 7
  if (hoodie) p.shape('M-32 37 Q-60 26 -51 8 Q-39 -6 -3 9 Q33 -1 43 15 L31 34Z', coat, 5)
  p.shape('M-39 53 Q-46 29 -26 12 Q-11 1 21 10 Q40 17 39 48 Q39 59 25 60 H-26 Q-35 59 -39 53Z', p.fade(21, 55, coat, fold), 5)
  p.shape('M-32 24 Q-9 36 28 22 L23 12 L-20 11Z', fold)
  if (hoodie) {
    p.shape('M-27 15 L6 29 L29 16 Q33 27 9 35 Q-14 35 -27 15Z', fold, 3)
    p.line('M-7 32 L-9 44 M21 30 L23 40', WHITE, 3.5)
    p.line('M-9 43 V47 M23 39 V43', id === 7 ? LIME : GOLD, 4)
    if (id === 7) {
      p.line('M-2 39 L5 44 L-2 49 M9 49 H17', LIME, 4)
      p.line('M-15 56 H4', '#ff45ba', 3)
      p.line('M4 56 H24', CYAN, 3)
    } else {
      p.line('M-2 54 L3 47 H17 L22 54', '#361f75', 3)
    }
  } else if (id === 1 || id === 4 || id === 14) {
    p.shape('M-15 16 L9 55 L29 17Z', WHITE, 3)
    if (id === 1) {
      p.shape('M-21 19 L-4 41 L-6 31 L9 55 L-11 44 L-24 32 L-15 29Z M27 20 L13 51 L34 32 L28 29 L35 22Z', '#6ae6d3', 3)
      p.oval(9, 52, 3, 3, GOLD)
    } else {
      p.shape('M-13 19 L-3 34 L8 24 L21 34 L29 18Z', WHITE, 3)
      p.shape('M1 28 L8 23 L16 28 L12 34 L18 50 L9 57 L2 50 L6 34Z', RED, 3)
      p.line('M8 38 L13 43', '#ffa077', 2.5)
    }
  } else if (id === 2) {
    p.shape('M-16 32 L5 38 L30 30 L23 41 L28 42 L8 50 L-12 45 L-9 41Z', RED)
    skull(p, 6, 40, 0.73, WHITE)
  } else if (id === 3) {
    p.line('M-18 22 Q4 51 24 20', '#c598ff', 3)
    p.shape('M11 33 Q-2 42 15 48 Q-5 51 -3 39 Q0 32 11 33Z', GOLD, 2)
  } else if (id === 6) {
    p.line('M-24 16 L-4 33 L16 18', '#5f40bc', 5)
    p.push(-4, 39, 0.14)
    p.box(-12, -10, 24, 24, 3, WHITE, 3.5)
    p.box(-5, -13, 10, 5, 2, '#584397')
    p.oval(-4, -1, 3, 3, '#3ea0c7')
    p.line('M-7 6 Q-4 1 -1 6 M2 0 H7 M2 5 H6', '#3ea0c7', 2.5)
    p.pop()
  } else if (id === 8) {
    p.shape('M-12 14 L-6 58 H18 L27 15Z', '#448dac', 3)
    p.line('M-6 36 H18 M-5 47 H16', WHITE, 5)
    p.box(-29, 33, 18, 17, 4, GOLD, 3)
    p.line('M-27 38 H-13', INK, 3)
  } else if (id === 9) {
    p.box(-29, 20, 59, 35, 9, '#9fb8da', 5)
    p.box(-20, 28, 42, 18, 5, BLACK)
    p.line('M-13 33 V41 M-5 33 V41 M3 33 V41', CYAN, 4)
    p.oval(14, 37, 5, 5, RED)
  } else if (id === 10) {
    p.shape('M-23 15 H26 L4 56Z', WHITE, 4)
    p.line('M-27 17 L28 54', INK, 13)
    p.line('M-27 17 L28 54', '#813841', 7)
    p.line('M-25 56 V43 M-16 55 V47', GOLD, 4)
  } else if (id === 11) {
    p.shape('M-22 17 L4 41 L29 14Z', '#1e2145', 4)
    p.line('M5 40 V57 M-26 24 L-18 54 M31 23 L28 50', WHITE, 3)
  } else if (id === 12) {
    p.shape('M-43 10 L2 31 L45 10 L30 27 L36 31 L2 56 L-33 32 L-26 27Z', '#b61f5c', 5)
    p.shape('M-9 34 L2 24 L14 34 L3 49Z', '#ff3574', 4)
    p.line('M-3 34 L2 30', WHITE, 3)
  }
}

function hand(p: Pen, id: number, x: number, y: number, turn = 0, scale = 1) {
  const { skin, shade } = colors[id]
  p.push(x, y, turn, scale)
  p.shape('M-9 5 Q-13 -8 -5 -10 Q0 -15 6 -10 Q14 -9 12 0 Q13 9 3 11 Q-6 12 -9 5Z', skin, 4.5)
  p.shape('M-7 2 Q-4 10 9 4 Q6 10 -1 9 Q-6 9 -7 2Z', shade)
  p.line('M3 -8 Q0 -3 6 -2 L10 -3 M0 3 L6 3', id === 7 || id === 12 ? '#7856a5' : shade, 2.5)
  p.pop()
}

function sleeve(p: Pen, id: number, far: boolean) {
  const { coat, fold } = colors[id]
  p.push(far ? 31 : -30, 30, far ? -0.35 : 0, far ? -0.87 : 1, 1)
  p.shape('M0 -12 Q-14 -15 -17 0 Q-21 16 -8 22 L9 24 L16 8 L1 2Z', p.fade(-10, 21, coat, fold), 5)
  p.line('M-11 3 Q-11 -5 -5 -6', '#ffffff75', 3.5)
  if (id === 7 || id === 11) {
    p.line('M-15 9 Q-9 14 9 16', id === 7 ? CYAN : WHITE, 4)
    p.line('M-13 14 L6 20', id === 7 ? '#ff42bc' : WHITE, 2.5)
  } else if (id === 10) {
    p.box(-18, -11, 24, 10, 4, GOLD, 3)
    p.line('M-13 0 V5 M-7 0 V6 M-1 0 V4', GOLD, 3)
  } else if (id === 4 || id === 2) {
    p.line('M1 9 L-5 19', id === 4 ? WHITE : RED, 6)
  }
  p.pop()
}

// Hair silhouettes, hats and masks are drawn in the head's local frame.
const face = 'M-47 -20 Q-51 -59 -5 -61 Q43 -67 51 -35 Q56 -23 53 -12 C63 11 42 21 13 21 Q-22 23 -39 6 Q-54 4 -47 -20Z'
function cheeks(p: Pen, id: number) {
  const { skin, shade } = colors[id]
  p.shape(face, p.fade(-39, 19, skin, shade), 5.5)
  p.shape('M-36 -23 Q-16 -43 41 -35 Q51 -32 50 -11 Q60 9 31 16 Q0 21 -24 7Z', skin)
  p.oval(-43, -8, 13, 15, skin, 5, -0.26)
  p.line('M-49 -9 Q-44 -16 -40 -6 L-44 -4', shade, 4)
  p.oval(-24, 3, 10, 4.5, '#fa5e6155', 0, 0.12)
  p.oval(44, 1, 7, 4, '#fa5e6155')
  if (id === 6 || id === 5) {
    for (const x of [-24, 43]) {
      p.oval(x - 4, 1, 1.6, 1.6, '#963e36')
      p.oval(x + 3, 2, 1.6, 1.6, '#963e36')
      p.oval(x, 6, 1.6, 1.6, '#963e36')
    }
  }
}

function headphones(p: Pen, accent: string, mic: boolean) {
  p.line('M-52 -10 C-66 -51 -32 -84 9 -70', BLACK, 13)
  p.line('M-54 -20 Q-54 -61 -16 -71', '#526182', 5)
  p.line('M-54 -25 Q-55 -43 -43 -55', accent, 3)
  p.push(-50, -13, -0.16)
  p.box(-16, -23, 37, 48, 16, BLACK, 5)
  p.box(-18, -19, 30, 40, 13, '#283353', 4)
  p.oval(-4, 0, 12, 16, accent)
  p.oval(-4, 0, 8, 12, '#17213e')
  p.line('M-8 -8 L-5 -11', WHITE, 3)
  p.line('M-5 -3 V4 M0 -6 V6', accent, 2.4)
  p.pop()
  if (mic) {
    p.line('M-46 3 Q-39 16 -18 11', INK, 5)
    p.box(-25, 5, 18, 11, 5, '#35406a', 3)
    p.line('M-13 9 V12', accent, 2)
  }
}

function dave(p: Pen) {
  p.shape('M-44 7 L-59 11 L-57 -6 Q-73 -4 -77 -15 L-67 -19 Q-80 -26 -82 -44 L-66 -39 Q-77 -55 -67 -70 L-50 -57 Q-56 -75 -43 -87 Q-37 -75 -26 -73 Q-25 -86 -9 -96 Q-7 -84 4 -79 Q19 -92 40 -86 L29 -74 Q57 -78 69 -59 L52 -56 Q67 -51 71 -34 Q54 -41 39 -29 L32 -44 Q15 -32 -11 -32 L-6 -44 Q-22 -43 -37 -17Z', p.fade(-92, -25, '#9e5026', '#462233'), 6)
  p.shape('M-75 -38 L-57 -32 L-63 -52 L-38 -35 L-43 -17 L-67 -18 L-60 -23Z', '#381f33')
  p.shape('M-64 -62 Q-56 -50 -41 -47 L-51 -48Z M-41 -79 L-23 -65 L-31 -54 Q-42 -63 -41 -79Z', '#f19b46')
  headphones(p, CYAN, false)
  p.shape('M-35 -47 Q-26 -65 -8 -75 L-12 -84 L6 -74 Q16 -85 36 -84 L24 -70 Q47 -74 63 -60 L45 -55 Q59 -51 65 -40 Q45 -43 37 -34 L30 -46 Q11 -32 -13 -32 L-7 -45 L-32 -34Z', p.fade(-79, -34, '#854020', '#4b2530'))
  p.line('M-33 -34 L-7 -45 L-13 -32 Q11 -32 30 -46 L37 -34 Q46 -43 65 -40', INK, 4)
  p.shape('M-27 -54 Q-7 -76 26 -80 L10 -69 L19 -69 Q4 -56 -14 -53 L-5 -62Z M16 -54 Q34 -71 53 -61 Q38 -62 25 -53 L29 -59Z', '#d57a34')
  p.line('M-16 -64 L-7 -69 M0 -72 L4 -73 M35 -62 L42 -63', '#ffbf65', 3.5)
  p.line('M-23 2 Q-15 9 -5 4 M32 3 Q38 6 44 2', '#c76c68', 3)
}

function priya(p: Pen) {
  p.oval(-41, -58, 29, 28, '#1e1c36', 6, -0.28)
  p.shape('M-65 -60 Q-55 -85 -34 -78 Q-53 -75 -58 -58 L-53 -66 L-56 -53Z', '#4f486f')
  p.line('M-61 -40 Q-52 -64 -27 -69', GOLD, 9)
  p.shape('M-52 -6 Q-77 -44 -38 -65 Q-7 -88 26 -72 Q60 -67 59 -28 Q42 -25 29 -49 Q21 -34 -9 -34 L-3 -43 Q-22 -33 -30 -34 L-40 -10Z', p.fade(-74, -18, '#39314f', '#17182c'), 5.5)
  p.shape('M-42 -48 Q-26 -72 12 -66 Q-10 -64 -28 -49 L-20 -59Z M29 -63 Q51 -61 53 -41 Q44 -57 29 -63Z', '#71618a')
  p.line('M-25 -52 Q-9 -52 8 -64', '#a68dab', 3)
  p.oval(-41, 5, 6, 8, GOLD, 3)
  p.push(-4, 1, 0, 0.88, 0.94)
  headphones(p, '#66ffe1', true)
  p.pop()
}

function gary(p: Pen) {
  p.shape('M-40 -8 Q-67 -11 -59 -39 L-69 -37 Q-64 -58 -45 -61 L-54 -70 Q-38 -79 -27 -72 Q-14 -89 5 -80 Q28 -92 45 -71 Q66 -66 60 -47 Q58 -27 28 -33 L36 -44 Q15 -31 -5 -38 L-23 -33 L-34 -12Z', p.fade(-78, -15, '#ce6026', '#763035'), 6)
  p.shape('M-45 -48 Q-24 -79 8 -71 L-6 -64 Q21 -75 41 -62 Q16 -65 1 -54 L5 -61 Q-23 -60 -45 -48Z', '#ff9c3b')
  p.line('M-26 -64 L-20 -67 M18 -68 Q29 -69 35 -65', '#ffcd67', 3.5)
  p.shape('M-36 -13 Q-32 4 -9 4 Q-1 -5 14 -1 Q32 -5 38 3 L54 -6 L54 7 L59 7 Q56 20 39 23 L43 28 Q29 34 15 30 L6 36 L0 31 Q-21 36 -30 22 L-34 26 Q-45 14 -36 -13Z', p.fade(0, 33, '#aa4120', '#602438'), 4.5)
  p.shape('M-30 9 L-19 17 L-20 11 L-4 23 Q-24 21 -30 9Z M25 24 L43 11 L39 20Z', '#d8622b')
  p.shape('M-14 8 Q-1 -7 14 0 Q28 -6 43 7 L31 9 L17 5 L-1 10Z', '#ea762b', 3)
}

function luna(p: Pen) {
  p.shape('M-41 0 Q-73 -8 -60 -44 C-54 -89 13 -91 43 -64 Q67 -52 56 -14 L44 -37 Q22 -25 -7 -33 L4 -45 Q-12 -38 -28 -38 L-32 -10Z', p.fade(-78, -12, '#cc70ff', '#5425ac'), 5.5)
  p.shape('M-54 -36 Q-41 -76 3 -71 Q-16 -67 -23 -54 L-21 -64 Q-37 -58 -54 -36Z M-4 -53 Q23 -70 44 -51 Q29 -57 21 -50 L24 -57Z', '#f4aeff')
  p.shape('M-52 -41 Q-33 -41 -34 -22 Q-36 1 -26 14 Q-61 10 -52 -41Z', '#8245dd', 4)
  p.shape('M-36 -63 C-46 -46 -33 -39 -21 -46 Q-34 -31 -46 -43 Q-54 -56 -36 -63Z', GOLD, 3)
  glint(p, -21, -57, 7)
}

function frank(p: Pen) {
  p.shape('M-47 -10 Q-68 -40 -42 -59 Q-23 -74 15 -72 L34 -76 L33 -69 Q60 -62 56 -28 L44 -34 L32 -54 Q17 -32 -26 -37 L-34 -15Z', p.fade(-70, -21, '#804734', '#422639'), 5.5)
  p.shape('M-46 -42 Q-21 -68 19 -64 Q8 -55 -22 -49 L-12 -56Z M32 -61 L39 -59 L50 -40Z', '#bd7544')
  p.line('M-27 -57 Q-17 -62 -8 -62', '#eca65a', 3)
  p.line('M29 -66 Q17 -48 -11 -45', '#3d2231', 3)
}

function note(p: Pen, x: number, y: number, turn: number, color: string) {
  p.push(x, y, turn)
  p.shape('M-11 -12 H12 V6 L6 12 H-11Z', color, 3)
  p.shape('M5 5 H11 L5 11Z', WHITE)
  p.line('M-5 -5 H6 M-5 1 H1', '#804339', 2.5)
  p.pop()
}

function mel(p: Pen) {
  p.shape('M-48 -5 L-65 -16 L-59 -21 L-75 -37 L-62 -37 Q-72 -58 -50 -63 L-56 -74 L-32 -69 L-24 -84 L-8 -73 Q8 -94 32 -83 L24 -74 Q53 -79 54 -60 L66 -55 L55 -49 Q67 -40 55 -24 L39 -40 L30 -34 L23 -48 Q10 -32 -15 -32 L-9 -42 L-31 -32 L-36 -10Z', p.fade(-84, -12, '#ff7142', '#b12452'), 6)
  headphones(p, LIME, true)
  p.shape('M-24 -54 L-8 -70 L-10 -60 L16 -75 L10 -63 L40 -66 L27 -53 L19 -57 L-4 -41 L-2 -52Z', '#ff9f3f')
  p.line('M-8 -55 L2 -61 M9 -65 L13 -67', '#ffe168', 3.5)
  note(p, 38, -54, 0.23, '#ffea67')
}

function intern(p: Pen, t: number) {
  p.push(1, -61, 0.09 * sin(t * 2))
  p.shape('M-11 6 Q-13 -11 -26 -23 Q-9 -24 -2 -11 Q0 -28 18 -30 Q7 -18 9 2Z', GOLD, 4.5)
  p.pop()
  p.shape('M-44 -7 Q-66 -24 -56 -42 L-64 -41 Q-61 -62 -34 -63 Q-11 -79 12 -69 Q49 -73 61 -42 L54 -44 L53 -29 L36 -42 L27 -34 L22 -46 Q7 -30 -16 -34 L-10 -44 L-33 -31 L-34 -15Z', p.fade(-66, -21, '#ffde57', '#ed7825'), 5.5)
  p.shape('M-46 -43 Q-36 -63 -6 -63 L-16 -55 Q9 -66 22 -58 L-5 -51 L-1 -58 Q-29 -55 -46 -43Z', '#fff59b')
  p.line('M-36 -50 L-29 -54 M26 -58 L33 -56', WHITE, 3.5)
}

function kiddy(p: Pen, t: number) {
  p.shape('M-41 24 Q-82 16 -76 -27 Q-73 -54 -49 -70 L-53 -84 L-22 -80 Q9 -98 40 -74 Q73 -55 69 -12 Q69 17 38 27Z', p.fade(-85, 18, '#a550ff', '#40138a'), 6)
  p.shape('M-71 -13 Q-57 -61 -7 -76 Q-54 -53 -53 -3 L-38 19 Q-64 14 -71 -13Z', '#6724b6')
  p.line('M-63 -42 Q-52 -65 -21 -72', '#db97ff', 5)
  const opening = 'M-48 -11 C-45 -47 36 -62 55 -25 Q73 18 14 22 Q-48 26 -48 -11Z'
  p.shape(opening, p.fade(-35, 22, BLACK, '#211842'), 12)
  p.line('M-42 6 Q-60 -22 -20 -38', '#ff3dba', 5)
  p.line('M-20 -38 Q5 -49 30 -43', '#7e77ff', 5)
  p.line('M30 -43 Q61 -38 58 -9', CYAN, 5)
  p.line('M58 -9 Q56 8 38 15', LIME, 5)
  p.line('M38 15 Q-12 33 -42 6', '#ff9a24', 5)
  // Inverted shades perched on the hood; the bridge hangs below the lenses.
  p.push(2, -56, -0.15, 1, -1)
  p.line('M-50 -5 H48 M-5 -1 Q0 -7 6 -1', INK, 7)
  for (const side of [-1, 1]) {
    p.push(side * 21, 0)
    p.shape('M-17 -9 H17 L15 3 Q13 12 2 12 H-5 Q-16 11 -17 -9Z', '#070c25', 4, '#e6ecff')
    p.shape('M-12 -6 H-3 L5 8 H-4Z M2 -6 H6 L13 4 L11 8Z', side === 1 ? '#358aff' : '#c140dc')
    p.pop()
  }
  p.pop()
  glint(p, 38, -54, 5 + 2 * sin(t * 3))
}

function fisherman(p: Pen) {
  p.shape('M-45 6 Q-68 -2 -58 -29 L-63 -38 L-32 -41 L-37 -15Z', '#b4b8bf', 5)
  p.shape('M-53 -37 Q-55 -65 -41 -78 Q-13 -91 24 -79 Q46 -75 51 -42Z', p.fade(-83, -36, '#c5c368', '#677543'), 5.5)
  p.shape('M-51 -58 Q-4 -49 46 -60 L51 -43 L-52 -40Z', ORANGE, 4)
  p.line('M-38 -68 Q-27 -76 -13 -75', '#f9ef96', 4)
  p.oval(15, -69, 4, 4, '#313047')
  p.oval(28, -67, 4, 4, '#313047')
  p.shape('M-66 -32 Q-58 -52 -37 -48 Q13 -42 49 -53 Q64 -51 69 -34 Q63 -27 43 -33 Q9 -38 -23 -32 Q-58 -22 -66 -32Z', '#bdb85a', 5)
  p.line('M-54 -35 L-39 -39 M28 -42 L47 -44', '#f3e782', 3)
  p.line('M-36 -53 Q-29 -26 -42 -27 Q-52 -27 -49 -39 L-45 -36', '#253650', 4)
  p.oval(-36, -58, 7, 10, RED, 3, 0.4)
  p.line('M-40 -57 L-33 -54', WHITE, 3)
  p.shape('M16 -2 Q1 -6 -11 4 Q-25 14 -35 4 Q-26 27 -4 17 L-7 21 Q5 20 16 7 Q27 17 41 16 L39 13 Q55 17 61 2 Q49 9 40 1 Q29 -8 16 -2Z', '#fff1d0', 4)
  p.shape('M-23 12 Q-3 15 8 4 L-1 14Z M27 4 L45 11 L33 11Z', '#b6a6a5')
}

function toast(p: Pen, x: number, y: number, turn: number, scale: number) {
  p.push(x, y, turn, scale)
  p.shape('M-19 20 L-18 -2 Q-30 -7 -23 -17 Q-17 -26 2 -24 Q25 -26 26 -11 Q26 -5 19 -2 L19 20Z', '#ce6029', 5)
  p.shape('M-13 15 L-13 -6 Q-24 -14 -9 -18 Q14 -22 19 -13 Q21 -9 13 -6 V15Z', '#ffda78')
  p.oval(-6, -9, 3, 3, '#eba044')
  p.oval(4, -3, 2.5, 2.5, '#eba044')
  p.pop()
}

function botLord(p: Pen, t: number) {
  p.box(-62, -59, 121, 82, 22, p.fade(-60, 17, '#f4fcff', '#738bb4'), 6)
  p.box(-46, -63, 88, 14, 7, '#3c496e', 4)
  toast(p, -19, -68 + 4 * sin(t), -0.18, 0.96)
  toast(p, 16, -64 - 3 * sin(t), 0.12, 0.88)
  p.line('M-43 -53 H39', INK, 5)
  p.box(-42, -39, 96, 54, 15, '#4b608b', 4)
  p.box(-38, -35, 89, 46, 13, BLACK)
  p.line('M-54 -32 V1', INK, 5)
  p.box(-72, -26 + 6 * sin(t), 23, 14, 5, RED, 4)
  p.line('M-43 -45 H19 M26 -45 H35', WHITE, 3.5)
  p.line('M-52 9 L-48 12 M39 18 H42', INK, 3)
}

function captain(p: Pen) {
  p.shape('M-53 -1 L-62 -32 L-36 -32 L-35 16 L-42 25 L-51 17Z', '#341d32', 5)
  p.line('M-54 3 L-39 0 M-52 12 L-39 9', GOLD, 4)
  p.shape('M-34 -33 Q-65 -48 -80 -25 L-62 -26 L-72 -9 L-36 -17Z', RED, 4)
  p.shape('M-51 -24 L-46 -51 L49 -54 L56 -30 Q29 -41 -10 -32Z', '#e92b4c', 5)
  p.line('M-39 -33 Q-13 -41 26 -41', '#ff8464', 4)
  p.shape('M-54 -35 Q-68 -42 -70 -65 L-45 -57 Q-13 -110 24 -84 L46 -61 L67 -69 Q70 -48 53 -37 Q12 -53 -54 -35Z', p.fade(-88, -34, '#40355a', '#171732'), 6)
  p.line('M-64 -57 L-44 -51 Q-11 -102 19 -80 L44 -54 L62 -61', GOLD, 5)
  p.line('M-47 -43 Q9 -57 50 -44', '#e99331', 3)
  skull(p, 3, -64, 0.99, WHITE)
  p.oval(-43, 0, 7, 8, GOLD, 3)
  p.line('M29 -25 L43 -1', '#75303a', 3)
}

function bro(p: Pen) {
  p.shape('M-37 -13 L-55 -20 L-60 -44 L-50 -39 L-63 -64 L-38 -58 L-47 -81 L-14 -70 Q1 -89 29 -88 L20 -78 Q54 -84 61 -57 Q67 -32 36 -32 L41 -42 Q8 -28 -26 -36Z', p.fade(-87, -27, '#fff26f', '#e88123'), 6)
  p.shape('M-39 -49 L-26 -51 L-35 -66 L-10 -53 Q10 -76 36 -71 Q15 -68 -1 -47Z M24 -51 Q41 -65 52 -53 L35 -53Z', '#fff8ac')
  p.line('M-40 -33 L-35 -27 M-39 -41 L-34 -35 M1 -61 L13 -69', '#af5427', 3)
  p.shape('M-33 -6 Q-28 12 9 15 L17 13 L25 15 L47 9 Q34 26 1 22 Q-25 20 -33 -6Z', '#86402b')
  p.line('M-22 8 L-19 5 M-15 12 L-12 9 M-7 14 L-5 11 M33 13 L35 10', '#813535', 2.5)
  diamond(p, -43, 3, 0.51)
}

function overlord(p: Pen) {
  p.shape('M-54 23 L-65 -25 L-57 -17 L-53 -58 L-32 -43 L-4 -69 L23 -44 L52 -57 L50 -32 L61 -41 L60 7 L33 27Z', p.fade(-61, 25, '#7952ad', '#282040'), 6)
  p.shape('M-43 -34 L10 -24 L48 -37 Q70 9 17 24 Q-39 23 -43 -34Z', BLACK, 5)
  p.line('M-49 -45 L-24 -34 L-4 -55 L18 -35 L45 -46', '#f589cd', 4)
  p.shape('M-17 -41 L-4 -61 L8 -42 L-4 -26Z', '#ff255b', 4)
  p.line('M-11 -41 L-5 -51', '#ffdce8', 3)
  p.line('M-54 -11 L-47 9 M52 -10 L50 5', '#9b6bda', 4)
}

function headArt(p: Pen, id: number, t: number) {
  if (id < 7 || id === 8 || id === 10 || id === 11) cheeks(p, id)
  switch (id) {
    case 0: dave(p); break
    case 1: priya(p); break
    case 2: gary(p); break
    case 3: luna(p); break
    case 4: frank(p); break
    case 5: mel(p); break
    case 6: intern(p, t); break
    case 7: kiddy(p, t); break
    case 8: fisherman(p); break
    case 9: botLord(p, t); break
    case 10: captain(p); break
    case 11: bro(p); break
    case 12: overlord(p); break
  }
}

const goggles = [
  'M-33 -29 Q-33 -36 -25 -35 L7 -30 Q12 -29 12 -23 L10 -7 Q9 1 0 1 H-21 Q-31 1 -32 -8Z',
  'M18 -24 Q18 -29 24 -30 L49 -35 Q56 -36 56 -29 L54 -8 Q53 0 46 0 H28 Q20 0 19 -8Z',
]
const shades = [
  'M-36 -23 L-27 -34 H2 L12 -22 L-6 2 L-18 2Z',
  'M17 -22 L24 -34 H48 L56 -24 L41 1 H32Z',
]

function glasses(p: Pen, id: number, rim: boolean) {
  const d = id === 0
  const lens = d ? p.fade(-32, 0, '#16d8ff', '#a0ffff')
    : id === 11 ? p.fade(-32, 0, '#5a56ca', CYAN) : '#cdfaff75'
  if (rim) {
    p.line('M-40 -23 L-30 -21 M10 -18 Q15 -21 20 -18', INK, d ? 7 : 4.5)
  }
  if (d || id === 11) {
    for (const path of d ? goggles : shades) {
      if (rim) p.line(path, BLACK, d ? 6.5 : 5)
      else p.shape(path, lens)
    }
    if (rim && d) {
      p.line('M-27 -28 L-22 -29 M-27 -23 V-17 M50 -28 L48 -18', WHITE, 3)
      p.line('M-28 -34 L-17 -32 M42 -33 L48 -34', '#3e5271', 2.5)
    } else if (rim) {
      p.line('M-30 -23 L-24 -29 H-18 M23 -23 L28 -29 H36 M47 -28 L50 -24', WHITE, 3.5)
      p.line('M-30 -22 L-17 -2 M5 -22 L-6 -2 M49 -21 L39 -3', '#99ffff', 2.5)
      glint(p, -27, -30, 9)
    }
  } else {
    for (const side of [1, -1]) {
      p.push(side === 1 ? -10 : 36, -14, 0, side === 1 ? 1 : 0.88, 1)
      const color = rim ? '#e3ffff15' : lens
      if (id === 3) p.oval(0, 0, 22, 21, color, rim ? 4 : 0, 0, '#392054')
      else p.box(-21, -17, 42, 33, 9, color, rim ? 4.5 : 0)
      if (rim) p.line('M-16 -7 Q-14 -12 -9 -13 M12 9 L15 5', WHITE, 3)
      p.pop()
    }
  }
}

const attitude = [0.28, 0.12, 0.07, -0.13, 0.15, -0.16, -0.07, 0.31, 0.21, 0.24, 0.28, 0.12, 0.35]
function eye(p: Pen, id: number, m: Mood, side: number, blink: number) {
  const glow = id === 7 ? LIME : id === 9 ? '#ff7338' : id === 12 ? '#ff3063' : ''
  const panic = m === 'panic'
  const fierce = m === 'aim' || m === 'fly'
  const sly = m === 'smug' || (m === 'idle' && (id === 7 || id === 8 || id === 11))
  const sleepy = (id === 0 || id === 3) && m === 'idle'
  const tilt = panic ? -0.32 : fierce ? 0.36 : sly ? 0.16 + side * 0.17 : attitude[id]
  const squint = sleepy || sly || fierce || (!!glow && !panic)
  const iris = id === 3 ? '#b178ff' : id === 6 ? '#1ea593' : '#4388bb'
  const wide = id === 6 || panic
  p.push(side === 1 ? -10 : 36, -14, 0, side === 1 ? 1 : -0.86, 1)
  if (m === 'hit') {
    p.line('M-9 -8 L9 8 M-9 8 L9 -8', glow || INK, 6)
  } else if (m === 'won' || blink < 0.18) {
    p.line(m === 'won' ? 'M-12 1 Q0 -16 11 1' : 'M-12 0 Q0 5 12 0', glow || INK, 5)
  } else {
    p.push(0, 0, tilt * 0.85, 1, blink * (m === 'aim' && side < 0 ? 0.66 : 1))
    const lid = glow && !panic ? 'M-17 -10 L16 -6 Q14 10 0 10 Q-15 10 -17 -10Z'
      : squint ? 'M-14 -8 Q-2 -10 14 -7 Q16 12 1 12 Q-14 12 -14 -8Z'
      : 'M-14 0 C-14 -20 14 -20 14 0 C14 19 -14 19 -14 0Z'
    if (glow) {
      p.line(lid, glow + '30', 9)
      p.line(lid, glow + '55', 5)
    }
    p.shape(lid, glow || (id === 0 ? '#ddffff' : WHITE), glow ? 0 : 3.4)
    p.push()
    p.c.clip(contour(lid))
    const pupil = panic ? 5 : wide ? 10.5 : 8.7
    p.push(side * (panic ? 2 : 4.1), squint ? 0.5 : 0, -tilt * 0.85)
    p.oval(0, 0, glow ? 4.5 : pupil, glow ? 8 : pupil * 1.27, BLACK)
    if (!glow && !panic) p.oval(0, 7, pupil * 0.64, 3.2, iris)
    p.oval(-side * (glow ? 1.5 : 2.5), -3.5, glow ? 2 : 3.6, glow ? 2 : 3.6, WHITE)
    if (!glow && !panic) p.oval(3.5 * side, 5, 1.6, 1.6, WHITE)
    p.pop()
    p.pop()
    if (id === 1 || id === 3) p.line('M-12 -6 L-18 -10 M-13 -2 L-18 -3', INK, 3)
    p.pop()
  }
  if (!glow && m !== 'hit') {
    const high = panic || (sly && side < 0) || m === 'won'
    p.push(0, high ? -18 : squint ? -10 : -15, m === 'won' ? -0.08 : tilt)
    p.shape('M-16 1 Q-8 -6 10 -3 Q16 -3 15 3 L7 4 Q-5 0 -16 1Z', id === 2 ? '#6f2930' : INK)
    p.pop()
  }
  p.pop()
}

function mouth(p: Pen, id: number, m: Mood) {
  const neon = id === 7 ? LIME : id === 12 ? '#ff6082' : id === 9 ? '#ff943a' : ''
  const open = m === 'panic' || m === 'won' || m === 'fly' || (m === 'idle' && id === 6)
  p.push(15, id === 2 || id === 8 ? 12 : id === 9 ? 5 : 8, 0, id === 9 ? 0.78 : 1)
  if (open) {
    if (m === 'panic') p.oval(0, 0, 9, 9, BLACK, 3, 0, neon || INK)
    else p.shape('M-13 -4 Q-3 -1 13 -5 Q12 8 1 9 Q-10 10 -13 -4Z', BLACK, 3, neon || INK)
    if (m !== 'panic') p.line('M-8 -2 Q0 0 8 -3', WHITE, 3)
    p.oval(0, 5, 5.8, 2.5, '#ff637a')
  } else if (m === 'hit' || (id === 0 && m === 'idle') || (id === 9 && m === 'idle')) {
    p.shape('M-12 2 Q-9 -6 5 -4 Q13 -5 12 3 Q0 1 -12 5Z', neon || WHITE, 3)
    p.line('M3 -3 V1', INK, 2)
  } else if (m === 'aim' || (m === 'idle' && (id === 3 || id === 4 || id === 5))) {
    p.line(id === 5 ? 'M-9 2 L-4 -2 L1 1 L6 -2 L10 0' : 'M-8 2 Q-2 -3 8 0', neon || INK, 4)
  } else if (id >= 7 || m === 'smug') {
    p.shape('M-14 -2 Q-1 3 15 -5 Q8 8 -4 6 Q-10 5 -14 -2Z', neon || WHITE, 3)
    if (id === 10 || id === 11) p.box(1, 0, 5, 5, 1, GOLD)
    if (neon) p.line('M-3 1 L1 5 L4 -1', BLACK, 2.5)
  } else {
    p.line('M-9 -1 Q1 9 11 -3', INK, 4)
  }
  p.pop()
}

function expression(p: Pen, id: number, m: Mood, time: number) {
  const period = 3.4 + 0.17 * (id % 5)
  // Stagger the cast, but always leave time zero open-eyed for still portraits.
  const firstBlink = 0.6 + (id * 0.71) % 2.4
  const phase = (time - firstBlink) * PI / period
  const blink = m === 'idle' || m === 'smug' ? Math.min(1, Math.abs(sin(phase)) * 15) : 1
  const specs = id === 0 || id === 3 || id === 4 || id === 11
  if (specs) glasses(p, id, false)
  eye(p, id, m, 1, blink)
  eye(p, id, m, -1, blink)
  if (specs) glasses(p, id, true)
  if (id !== 7 && id !== 9 && id !== 12) {
    p.oval(16, -1, id === 8 ? 9 : 5, id === 8 ? 6 : 3.5, colors[id].shade)
    p.line('M15 -3 L17 -3', '#fff2daaa', 2.5)
  }
  mouth(p, id, m)
}

function coffee(p: Pen, t: number) {
  p.push(56, 36, -0.07)
  const handle = 'M16 -5 C34 -11 31 13 15 11'
  p.line(handle, INK, 11)
  p.line(handle, GOLD, 4)
  p.shape('M-19 -13 H19 L17 12 Q15 21 -8 19 Q-17 18 -17 11Z', p.fade(-11, 19, '#fff14a', '#ff981b'), 5)
  p.oval(0, -13, 19, 6, '#ffed74', 4)
  p.oval(0, -12, 14, 3.5, '#642b2b')
  p.line('M-13 -3 L-12 7', '#ffffac', 3)
  bolt(p, 2, 4, 0.78, INK)
  p.push(10, -21, 0.14 * sin(2 * t), 1, 0.92 + sin(t * 2) * 0.13)
  p.line('M-6 0 C2 -8 -14 -9 -4 -17 M5 -3 C13 -10 1 -13 10 -21', '#fffef0d9', 3.5)
  p.pop()
  p.pop()
  hand(p, 0, 37, 41, -0.18, 0.86)
}

function clipboard(p: Pen) {
  p.push(50, 40, 0.21, 0.94)
  p.box(-24, -28, 48, 56, 5, '#a65a34', 5)
  p.box(-19, -23, 38, 45, 2, WHITE)
  p.box(-10, -31, 20, 11, 3, '#a0b7cd', 3)
  for (const y of [-11, 1, 13]) {
    p.push(0, y)
    p.line('M-14 0 L-11 3 L-6 -3', '#08a784', 3)
    p.line('M-1 0 H12', '#6985a1', 3)
    p.pop()
  }
  p.line('M21 20 L30 -4', INK, 8)
  p.line('M21 20 L30 -4', RED, 4)
  p.pop()
  hand(p, 1, 30, 49, 0.35, 0.9)
}

function keyboard(p: Pen, t: number) {
  p.push(25, 58, -0.14, 0.96)
  p.box(-47, -14, 94, 32, 6, '#171d38', 5)
  p.box(-46, -15, 92, 28, 5, '#4b5c86', 3)
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 10; col++) {
      if (row === 2 && col > 2 && col < 7) continue
      const tint = row === 0 && col === 0 ? RED : sin(t * 6 + col - row) > 0.75 ? CYAN : ICE
      p.box(-42 + col * 8.6, -11 + row * 8, row === 2 && col === 2 ? 41 : 6.5, 5.5, 1, tint)
    }
  }
  p.pop()
  hand(p, 2, -16, 51 + 2 * sin(t * 7), 1.2, 0.92)
  hand(p, 2, 54, 39 - 2 * sin(t * 7), 1.6, 0.84)
}

function cloud(p: Pen, x: number, y: number, scale: number, t: number) {
  p.push(x, y + 2 * sin(t * 2), 0, scale)
  bolt(p, 2, 14, 0.95 + 0.1 * sin(t * 5), GOLD, 3.5)
  p.shape('M-19 7 Q-32 6 -28 -5 Q-26 -13 -17 -12 C-16 -30 13 -31 15 -13 Q29 -16 29 -3 Q30 8 17 8Z', p.fade(-23, 8, '#c6beff', '#645397'), 4.5)
  p.line('M-11 -13 Q-6 -23 4 -18 M-22 -6 H-20', '#eee8ff', 3.5)
  p.line('M-15 14 L-17 19 M19 13 L17 18', CYAN, 3)
  p.pop()
}

function paperwork(p: Pen, t: number) {
  p.push(49, 37, 0.21)
  p.push(-4, 2, -0.31)
  p.box(-19, -23, 38, 48, 2, '#bfdef7', 4)
  p.pop()
  p.box(-20, -24, 41, 50, 2, WHITE, 4)
  p.line('M-13 -15 H12 M-13 -8 H5 M-13 -1 H13 M-13 6 H-4', '#8099c3', 3)
  p.push(7, 11, -0.56)
  p.box(-13, -7, 26, 14, 2, '#ffe4de', 3, RED)
  p.line('M-8 0 H-5 M0 0 H8', RED, 3.5)
  p.pop()
  p.pop()
  hand(p, 4, 30, 51, 0.32, 0.81)
  p.push(-12, 39 + 2 * cos(t * 2), -0.12)
  p.shape('M-6 6 V-2 Q-18 -14 -5 -19 Q13 -22 11 -10 L7 -2 V6Z', RED, 4)
  p.line('M-6 -13 L-2 -15', '#ffbd9b', 3)
  p.box(-16, 5, 33, 10, 3, '#da2445', 4)
  p.line('M-13 16 H14', INK, 4)
  p.pop()
  hand(p, 4, -25, 40, 0.4, 0.86)
}

function cables(p: Pen, t: number) {
  p.line('M-31 14 Q1 42 28 14', INK, 10)
  for (const x of [-25, 23]) {
    p.push(x, 22, x * 0.018)
    p.box(-10, -11, 20, 24, 8, ORANGE, 4)
    p.box(-5, -6, 10, 13, 5, '#342049', 2.5)
    p.pop()
  }
  note(p, 0, 44, 0.18, '#ff8ab3')
  p.push(49, 41, sin(t * 2) * 0.07)
  const wire = 'M-8 1 C-30 7 -14 31 2 23 C23 14 -4 -8 -3 -17'
  for (let i = 0; i < 3; i++) {
    const color = [CYAN, GOLD, LIME][i]
    p.push(i * 7, 0, -0.2 + i * 0.38, 0.93, i === 1 ? 1.2 : 0.95)
    p.line(wire, INK, 9)
    p.line(wire, color, 4.5)
    p.box(-10, -31, 14, 16, 2, color, 3)
    p.box(-9, -34, 12, 9, 1, ICE, 2.5)
    p.line('M-5 -31 V-28 M0 -31 V-28', ORANGE, 2)
    p.pop()
  }
  p.pop()
  hand(p, 5, 46, 44, -0.16)
}

function laptop(p: Pen) {
  p.shape('M-7 49 H60 L54 61 H-6 Q-14 57 -7 49Z', '#a9c1de', 4)
  p.line('M-3 53 H14', INK, 2.5)
  p.shape('M8 55 L20 19 Q21 14 27 14 H70 Q76 15 74 21 L63 55Z', p.fade(16, 56, '#e6faff', '#729bd3'), 5)
  p.line('M26 21 H56 M64 21 H66', WHITE, 3)
  p.shape('M42 31 C34 21 23 33 42 46 C62 32 51 22 42 31Z', '#fc3a67', 2.5)

}

function bait(p: Pen, t: number) {
  const rod = 'M-25 62 Q-71 13 -78 -43'
  p.line(rod, INK, 9)
  p.line(rod, '#eea447', 4)
  p.line('M-29 59 L-46 37', '#4f2931', 9)
  p.oval(-53, 37, 10, 10, '#52769b', 4)
  p.oval(-53, 37, 4, 4, ICE)
  p.oval(-78, -43, 5, 5, GOLD, 3)
  p.push(-78, -42, -0.09 + 0.05 * sin(t))
  p.line('M0 0 V48 Q0 58 8 54 L11 49', INK, 3)
  p.push(6, 61, 0.19)
  p.box(-20, -13, 40, 27, 3, WHITE, 4)
  p.shape('M-18 -11 L0 3 L18 -11Z', '#a8d5ec', 3)
  p.oval(0, 2, 5, 5, RED, 2)
  p.pop()
  p.pop()
  hand(p, 8, -38, 44, -0.42)
  p.push(49, 38, -0.22)
  p.box(-25, -17, 50, 34, 5, '#ff365a', 4.5)
  p.line('M-22 -4 H22 M-9 -14 V14', GOLD, 5)
  p.shape('M-9 -6 Q-29 -15 -17 -21 Q-10 -23 -9 -9 Q-6 -25 3 -20 Q11 -12 -9 -6Z', GOLD, 3)
  p.line('M3 6 H17 M3 11 H11', WHITE, 2.5)
  p.pop()
  hand(p, 8, 31, 48, 0.2, 0.86)
}

function toaster(p: Pen, side: number, t: number) {
  p.push(54 * side, 37 + 3 * sin(t * 2 + side), 0.13 * side, 0.92)
  toast(p, 0, -18, side * 0.12, 0.62)
  p.shape('M-12 17 L-6 29 L0 22 L6 31 L12 17Z', GOLD, 3)
  p.box(-24, -15, 48, 36, 11, p.fade(-11, 21, WHITE, '#7997c3'), 5)
  p.line('M-14 -10 H13', INK, 3)
  p.box(-18, -5, 36, 19, 6, BLACK)
  p.line('M-12 1 L-5 5 M11 1 L5 5', RED, 5)
  p.box(22, -6, 9, 10, 3, CYAN, 3)
  p.pop()
}

function padlock(p: Pen) {
  p.push(24, 49, -0.13)
  p.line('M-13 -4 V-15 C-13 -33 13 -33 13 -15 V-4', INK, 13)
  p.line('M-13 -4 V-15 C-13 -33 13 -33 13 -15 V-4', '#d3e6fb', 6)
  p.box(-23, -10, 46, 35, 6, p.fade(-9, 24, '#fff262', '#ee841c'), 5)
  p.line('M-17 4 V-4 H-8', WHITE, 3)
  p.oval(1, 4, 6.5, 6.5, INK)
  p.shape('M-1 6 L-5 17 H7 L3 6Z', INK)
  p.pop()
  hand(p, 10, 47, 47, -0.3)
}

function parrot(p: Pen, t: number) {
  p.push(-60, 0, -0.12 + 0.07 * sin(t * 2))
  p.shape('M-8 4 L-23 36 L-12 31 L-9 38 L5 14Z', '#26a7c6', 4)
  p.oval(-1, 9, 15, 19, '#1fd6b4', 4)
  p.shape('M-10 -12 L-21 -32 L-8 -27 L-7 -36 L5 -26 L2 -15Z', CYAN, 4)
  p.box(-17, -23, 35, 29, 11, '#41e6dc', 4)
  p.oval(1, -10, 9, 9, BLACK, 2)
  p.oval(2, -10, 5, 5, RED)
  p.oval(4, -12, 2, 2, WHITE)
  p.shape('M14 -13 Q31 -10 23 4 L12 -2Z', GOLD, 3)
  p.shape('M-11 4 Q-23 6 -17 24 L-4 15 V7Z', '#387ad3', 3)
  p.line('M-6 26 V30 M2 26 V30', GOLD, 4)
  p.pop()
}

function chain(p: Pen, t: number) {
  for (let i = -4; i <= 4; i++) {
    const x = 4 + i * 7.8
    const y = 44 - i * i * 1.25
    p.oval(x, y, 7, 6, GOLD, 3, -i * 0.2)
    p.oval(x, y, 3, 2.4, i % 2 ? '#a95a1a' : '#ffef7a')
  }
  p.push(5, 43, sin(t * 2) * 0.1)
  p.oval(0, 13, 15, 15, GOLD, 4)
  diamond(p, 0, 13, 0.7)
  p.pop()
  hand(p, 11, 45, 40, -0.28, 1.22)
  diamond(p, 44, 38, 0.62)
  glint(p, 52, 31, 6 + 3 * sin(3 * t))
}

function fog(p: Pen, t: number) {
  for (const side of [-1, 1]) {
    p.push(side * (45 + 4 * sin(t + side)), 69 + 2 * sin(t * 2 + side), 0, side, 1)
    p.shape('M-53 14 Q-46 0 -27 7 Q-30 -7 -15 -5 C-15 -23 10 -21 8 -8 Q20 -14 28 -2 Q38 14 9 14Z', p.fade(-15, 16, '#b28cff', '#5963ac77'), 3, '#484779')
    p.line('M-9 -5 Q-5 -14 1 -7 M9 0 Q21 -8 23 3', '#e4cfff', 3)
    p.pop()
  }
}

function quack(p: Pen, mood: Mood, t: number) {
  p.shape('M-48 -16 Q-56 -55 -16 -63 L-27 -77 Q-9 -79 1 -68 L7 -82 Q20 -79 22 -62 Q57 -54 52 -14 Q49 22 1 21 Q-45 21 -48 -16Z', p.fade(-68, 21, '#fff784', GOLD), 5)
  p.line('M-36 -41 Q-29 -51 -18 -52', WHITE, 5)
  p.shape('M12 -8 Q29 -17 49 -7 Q75 -6 72 4 Q66 15 47 15 Q25 30 3 11 Q-5 1 12 -8Z', ORANGE, 4)
  if (mood === 'fly' || mood === 'panic') p.oval(33, 7, 17, 7, INK)
  else p.line('M9 5 Q28 14 56 5', INK, 3)
  p.line('M-47 -28 L-25 -21 M7 -23 H29', INK, 5)
  for (const x of [-6, 40]) {
    p.push(x, x < 0 ? -23 : -26)
    p.oval(0, 0, x < 0 ? 20 : 16, 19, ICE, 5)
    p.line('M-12 0 L-4 -9', WHITE, 4)
    if (mood === 'hit') p.line('M-4 -5 L6 5 M6 -5 L-4 5')
    else if (mood === 'won' || sin(t) > .992) p.line('M-3 3 Q3 -4 10 3')
    else p.oval(mood === 'aim' ? 9 : 5, 1, 4, 8, INK)
    p.line(mood === 'aim' && x < 0 ? 'M-10 -28 L8 -21' : 'M-8 -24 L6 -28')
    p.pop()
  }
}

function wings(p: Pen, t: number, m: Mood) {
  if (m !== 'won') {
    p.push(51, 41, .22)
    p.box(-20, -25, 40, 52, 5, '#a45b39', 5)
    p.box(-16, -21, 32, 44, 2, WHITE)
    p.box(-9, -28, 18, 9, 3, '#9db1cc', 3)
    p.line('M-10 -10 H10 M-10 -3 H5', '#816c94', 3)
    p.line('M-11 11 L-5 6 L0 13 L10 5', RED, 3)
    p.pop()
  }
  for (const side of [-1, 1]) {
    const clap = m === 'won' ? 12 * (1 + sin(5 * t)) : 0
    p.push(side * (36 - clap), 41 - clap * .27, side * .42, side, 1)
    p.oval(0, 0, 20, 12, GOLD, 4)
    p.line('M7 -4 L17 -4 M8 3 L18 3', ORANGE, 2)
    p.pop()
  }
}

function headgear(p: Pen, costume: number) {
  if (costume === 1) {
    p.shape('M-48 -42 Q-37 -82 0 -78 Q34 -78 42 -49 L65 -43 Q68 -35 43 -35 L-47 -35Z', GOLD, 5)
    p.line('M-46 -44 H43 M-7 -76 V-54 M6 -76 V-54', ORANGE, 5)
    p.line('M-33 -57 L-23 -67', WHITE, 5)
  } else if (costume === 2) {
    p.oval(0, -23, 65, 66, '#48e8ff22', 6, 0, CYAN)
    p.line('M-52 -38 Q-44 -65 -15 -73', WHITE, 6)
    p.box(-72, -36, 16, 35, 6, '#8351fc', 4)
    p.line('M-64 -25 V-14', CYAN, 4)
  } else if (costume === 3) {
    p.push(-15, -58, -.18)
    p.shape('M-28 -27 L-12 -12 L0 -34 L13 -12 L29 -26 L23 6 H-23Z', GOLD, 5)
    p.box(-25, 0, 50, 9, 3, ORANGE, 3)
    p.oval(0, -9, 6, 8, RED, 3)
    p.pop()
  }
}

function raisedArm(p: Pen, id: number, t: number, panic: boolean) {
  const { coat, fold, skin } = colors[id]
  p.push(-32, 31, panic ? 0.17 * sin(t * 6) : 0.09 * cos(t * 3))
  p.shape('M5 -9 Q-3 -16 -13 -10 L-17 -17 L-37 -13 Q-37 8 -22 13 Q-12 18 3 9 Q11 2 5 -9Z', p.fade(-14, 12, coat, fold), 5)
  p.line('M-32 -6 L-17 -10', id === 7 ? CYAN : '#ffffff88', 4)
  if (panic) {
    p.push(-30, -25, -0.42)
    p.shape('M-10 6 L-16 -4 Q-18 -12 -10 -9 L-7 -5 L-7 -15 Q-4 -22 1 -15 L2 -6 L6 -12 Q13 -16 13 -8 L10 0 Q19 -4 16 4 Q12 15 0 14 Q-7 14 -10 6Z', skin, 4)
    p.pop()
  } else {
    hand(p, id, -29, -24, -0.5, 1.18)
  }
  p.pop()
}

function props(p: Pen, id: number, t: number, m: Mood) {
  if (id === 14) return wings(p, t, m)
  const victoryLift = id === 0 ? -.88 + .1 * sin(t * 3) : id === 1 ? -.18 : id === 2 ? 1.1 * sin(t * 3) : -.54
  const lift = m === 'won' ? victoryLift : m === 'panic' ? -0.3 + sin(t * 6) * 0.24 : m === 'aim' ? 0.2 : m === 'fly' ? -0.18 : sin(t + 0.5) * 0.04
  if (id === 3) cloud(p, -66, -35, 0.77, t + PI)
  if (id === 10) parrot(p, t)
  if (id === 5) cables(p, t)
  if (id === 11) chain(p, t)
  if (id === 12) {
    for (const side of [-1, 1]) {
      p.push(49 * side, 51)
      p.box(-15, -7, 30, 32, 7, '#504471', 5)
      p.oval(0, 1, 7, 7, '#ff245a', 3)
      hand(p, id, 0, -13 + 3 * sin(t + side), side * 0.33)
      p.pop()
    }
    return
  }
  if (id === 9) {
    toaster(p, -1, t)
    toaster(p, 1, t)
    return
  }
  if (id !== 2 && id !== 4 && id !== 8) {
    if (id !== 10 && (m === 'won' || m === 'panic')) {
      if (id === 1 && m === 'won') {
        p.line('M-31 32 L-61 8 L-49 -30', INK, 20)
        p.line('M-31 32 L-61 8 L-49 -30', colors[id].coat, 11)
        hand(p, id, -44, -32, .2)
        p.line('M-45 -39 L-22 -34', INK, 10)
        p.line('M-45 -39 L-22 -34', colors[id].skin, 5)
      } else raisedArm(p, id, t, m === 'panic')
    } else {
      p.push(-30, 30, -lift * 0.55)
      p.c.translate(30, -30)
      sleeve(p, id, false)
      if (id === 6) hand(p, id, -17, 50, 0.6, 0.8)
      else hand(p, id, -18, 46, 0.24)
      p.pop()
    }
  }
  if (id === 5 || id === 11) return
  const across = id === 2 || id === 4 || id === 6 || id === 8
  p.push(31, 32, across ? lift * 0.24 : lift)
  p.c.translate(-31, -32)
  switch (id) {
    case 0: coffee(p, t); break
    case 1: clipboard(p); break
    case 2: keyboard(p, t); break
    case 3:
      hand(p, 3, 41, 47, 0.7)
      cloud(p, 57, 21, 1, t)
      break
    case 4: paperwork(p, t); break
    case 6: laptop(p); break
    case 7:
      hand(p, 7, 45, 34, -0.3, 1.13)
      p.line('M40 34 L46 38 L50 32', LIME, 3)
      break
    case 8: bait(p, t); break
    case 10: padlock(p); break
  }
  p.pop()
}

function accents(p: Pen, t: number, m: Mood) {
  if (m === 'hit') {
    for (const side of [-1, 1]) {
      p.push(side * 69, -55 + side * 4 * cos(t * 3), t * side)
      p.shape('M0 -14 L4 -5 L14 -4 L7 3 L9 12 L0 8 L-10 12 L-7 3 L-14 -4 L-4 -5Z', GOLD, 3)
      p.pop()
    }
  } else if (m === 'won' || m === 'smug') {
    glint(p, 67, -35, 10 + 4 * sin(3 * t), '#fff67d')
    glint(p, 75, -20, 5 - 2 * sin(3 * t))
    if (m === 'won') glint(p, -75, -38, 10 - 4 * sin(3 * t), GOLD)
  } else if (m === 'panic') {
    p.push(68, -30 + 4 * sin(t * 4), 0.33)
    p.shape('M0 -16 C-4 -5 -15 4 -8 11 Q0 18 7 11 C14 4 4 -3 0 -16Z', CYAN, 3.5)
    p.line('M-5 4 V7', WHITE, 3)
    p.pop()
  }
}

/** Centered at (x, y). Size is the full diameter, time is in seconds and angle in radians. */
export function actor(c: CanvasRenderingContext2D, id: number, x: number, y: number, size: number, time: number, mood: Mood = 'idle', angle = 0, costume = 0): void {
  if (!(size > 0) || !Number.isInteger(id) || !colors[id]) return
  const hero = id < 7 || id === 14
  if (!hero) costume = 0
  const p = new Pen(c)
  const t = time * 2.6 + id * 1.81
  const breath = sin(t)
  const jolt = sin(t * 8)
  let lean = 0, rise = 0, tilt = 0, stretch = 1, rock = 0
  switch (mood) {
    case 'aim': lean = 5; rise = 5; tilt = 0.11; stretch = 0.93; break
    case 'fly': lean = 6; tilt = 0.08; rock = -0.12 + 0.03 * sin(3 * t); stretch = 0.95; break
    case 'hit': lean = -6; rise = 4; tilt = -0.2; stretch = 0.86 + 0.03 * jolt; rock = 0.07 * jolt; break
    case 'won':
      rise = -3
      tilt = -.1
      rock = .07 * sin(2 * t)
      switch (id) {
        case 0: tilt = -.24; rise -= 4 * Math.abs(jolt); break
        case 1: rock = 0; tilt = .14; lean = -5; break
        case 2: tilt = .24 * sin(t * 3); lean = 7 * cos(t * 3); break
        case 3: rise = -7 + 6 * breath; rock = -.11; break
        case 4: tilt = .21 + .18 * breath; rise = 6 + 6 * breath; rock = 0; break
        case 5: lean = 11 * breath; rock = .16 * breath; rise = -5 * cos(2 * t); break
        case 6: rock = -.32 + .1 * breath; tilt = .22; break
        case 14: rise = -5 * sin(t * 5); tilt = .12 * cos(t * 5); break
      }
      break
    case 'panic': lean = 2 * jolt; rise = -2; tilt = 0.07 * jolt; stretch = 1 + 0.025 * cos(6 * t); break
    case 'smug': lean = -3; tilt = -0.12; break
  }
  const unit = size / 206
  p.push(x, y, angle, hero ? unit : -unit, unit)
  c.lineCap = 'round'
  c.lineJoin = 'round'
  c.setLineDash([])
  p.push(0, 0, rock, 1 + (1 - stretch) * 0.56, stretch)
  if (mood === 'fly') {
    p.push(-85 + 4 * sin(t * 5), 0)
    p.line('M-10 -21 H27 M-5 1 H10 M-9 19 H22', '#96eeff', 4)
    p.pop()
  }
  if (costume === 3) {
    p.push(-26, 19, .08 * breath)
    p.shape('M0 0 Q-29 7 -67 49 L-52 48 L-55 62 Q-15 58 11 21Z', RED, 5)
    p.line('M-52 39 L-24 23', GOLD, 4)
    p.pop()
  }
  if (hero) chair(p, id, t, mood)
  else villainBase(p, id, t)

  p.push(lean * 0.45, 1.1 * breath + rise * 0.28, tilt * 0.3)
  if (id === 3) {
    p.push(-24, -28, 0.05 * sin(t + 1))
    p.shape('M-27 -18 Q-41 -5 -39 14 Q-40 47 -59 46 Q-51 65 -23 58 L-30 65 Q-7 69 10 46 L57 58 Q86 58 88 35 Q73 42 77 7 L46 -21Z', '#5525a1', 5)
    p.line('M-46 49 Q-27 49 -26 16', '#ae62ff', 5)
    p.pop()
  }
  sleeve(p, id, true)
  torso(p, id)
  if (id === 2 || id === 4 || id === 8 || id === 9 || id === 12) sleeve(p, id, false)
  const headSize = id === 12 ? 0.84 : 1
  p.push(lean * 0.55, 14 + rise * 0.72 + 1.5 * breath, tilt * 0.7 + 0.025 * sin(t + 0.7), headSize, headSize * (1 - 0.012 * breath))
  c.translate(0, -14)
  if (id === 14) quack(p, mood, t)
  else {
    headArt(p, id, t)
    expression(p, id, mood, time)
  }
  headgear(p, costume)
  p.pop()
  props(p, id, t, mood)
  p.pop()
  if (id === 12) fog(p, t)
  accents(p, t, mood)
  p.pop()
  p.pop()
}
