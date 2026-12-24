// Static city plates: distant cloud banks, lit windows, rain-slick neon rooftops.
export function city(canvas: HTMLCanvasElement) {
  const w = 1920,
    h = 1080
  canvas.width = w
  canvas.height = h
  const c = canvas.getContext('2d')!
  let seed = 717
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  function box(x: number, y: number, w: number, h: number, col: string | CanvasGradient) {
    c.fillStyle = col
    c.fillRect(x, y, w, h)
  }
  function glow(x: number, y: number, r: number, color: string) {
    const g = c.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, color)
    g.addColorStop(1, color.slice(0, 7) + '00')
    box(x - r, y - r, r * 2, r * 2, g)
  }
  function line(x: number, y: number, a: number, b: number, col: string, n: number) {
    c.strokeStyle = col
    c.lineWidth = n
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(a, b)
    c.stroke()
  }
  function fade(y: number, H: number, ...colors: string[]) {
    const g = c.createLinearGradient(0, y, 0, y + H)
    colors.forEach((col, i) => g.addColorStop(i / (colors.length - 1), col))
    return g
  }
  box(0, 0, w, h, fade(0, 1010, '#080d2d', '#121e57', '#343291', '#9141ba', '#ff4fa2', '#232762'))
  glow(380, 462, 720, '#055deeaa')
  glow(907, 628, 466, '#00c6ffd9')
  glow(1848, 669, 543, '#ff379ebe')
  for (let i = 0; i < 360; i++) {
    const x = rnd() * w,
      y = rnd() * 751,
      r = rnd() * 2.2
    box(x, y, r, r, '#92dfff')
    if (i % 24 === 0) {
      glow(x, y, 20, '#00afffae')
      line(x - 6, y, x + 6, y, '#e3feff', 2)
      line(x, y - 8, x, y + 8, '#e3feff', 2)
    }
  }
  // Banks of backlit vapor.
  for (let j = 0; j < 21; j++) {
    const x = rnd() * 2320 - 330,
      y = 170 + rnd() * 539,
      r = rnd() * 80 + 28
    c.fillStyle = fade(y - r, 1.6 * r, '#719aff25', '#463fba22', '#9bafff00')
    c.beginPath()
    c.moveTo(x - r * 3, y)
    for (let i = -2; i < 4; i++)
      c.ellipse(
        x + i * r * 0.7,
        y + rnd() * r * 0.38,
        r * 0.93,
        (1 - Math.abs(i) * 0.18) * r,
        0,
        Math.PI,
        2 * Math.PI,
      )
    c.lineTo(x + r * 4, y + r)
    c.lineTo(x - r * 3, y + r)
    c.fill()
  }
  for (let i = 0; i < 65; i++) {
    const a = rnd() * Math.PI * 2
    const ray = (r: number, b: number) => [650 + Math.cos(b) * r, 555 + Math.sin(b) * r] as const
    c.beginPath()
    c.moveTo(...ray(215 + rnd() * 341, a))
    c.lineTo(...ray(1420, a - 0.018))
    c.lineTo(...ray(1420, a + 0.016))
    c.fillStyle = i % 2 ? '#49aaff12' : '#8b82ff0e'
    c.fill()
  }
  const neon = ['#17f6ff', '#ff40ae', '#a572ff', '#2f85ff', '#ffe691']
  for (let d = 0; d < 4; d++) {
    let x = -30
    while (x < w) {
      const W = 38 + rnd() * 68 + d * 19,
        y =
          565 +
          d * 104 +
          rnd() * 172 -
          87 * Math.sin(x * 0.006) -
          Math.max(0, 1 - Math.min(x, w - x) / 225) * 296
      const side = W * 0.26,
        color = neon[Math.floor(rnd() * 4)],
        front = ['#4941a1', '#2e2b7d', '#181c54', '#0a1031'][d]
      if (rnd() < 0.55) {
        box(x + W * 0.36, y - 19, W * 0.32, 22, front)
        box(x + W * 0.46, y - 73, 4, 66, front)
        glow(x + W * 0.46, y - 72, 15, '#ff2aae')
        box(x + W * 0.46, y - 74, 4, 6, '#ffdfff')
      }
      box(x, y, W, h - y, front)
      box(x, y, side, h - y, '#070d383f')
      box(x, y, W, 3, color + 'aa')
      box(x + side, y, 3, h - y, color + '80')
      for (let col = x + side + 8; col < x + W - 9; col += 14)
        for (let row = y + 16; row < h; row += 19)
          if (rnd() < 0.51)
            box(col, row, 8, 10, rnd() < 0.18 ? '#fff1b584' : color + (rnd() < 0.4 ? 'b0' : '43'))
      if (d && rnd() < 0.58) {
        box(x + 7, y + 12, 4, 137, color)
        box(x + W - 8, y + 5, 5, 88, color)
        glow(x + 7, y + 27, 27, color + '75')
      }
      if (d === 1) glow(x, y + 50, 144, color + '29')
      x += W + rnd() * 12
    }
  }
  // Black Hat HQ
  c.save()
  c.translate(1772, 603)
  c.rotate(0.046)
  const ink = '#111138',
    pink = '#ef3299'
  for (const s of [-1, 1]) {
    box(s * 58 - 4, -235, 8, 232, ink)
    box(s * 58 - 7, -207, 14, 69, ink)
    glow(s * 58, -234, 26, pink)
    box(s * 58 - 3, -238, 6, 9, '#ffbcdd')
    box(s * 100 - 24, -62, 48, 338, ink)
    box(s * 100 - 18, -58, 36, 3, pink)
    for (let j = 0; j < 16; j++) box(s * 100 - 11, -46 + j * 22, 22, 6, '#90368c')
  }
  box(-60, -145, 120, 55, ink)
  box(-81, -105, 162, 444, ink)
  box(-76, -101, 152, 9, pink)
  for (let i = 0; i < 9; i++) {
    box(-71, 56 + i * 23, 142, 10, '#372059')
    box(-62, 56 + i * 23, 117, 3, '#bd24a3')
  }
  box(-93, -82, 186, 134, '#080d2c')
  box(-84, -77, 168, 122, '#6e1b72')
  box(-78, -70, 156, 109, ink)
  glow(0, -10, 110, '#ff2481aa')
  c.fillStyle = '#ff5ba9'
  c.beginPath()
  c.ellipse(0, -21, 46, 33, 0, 0, Math.PI * 2)
  c.fill()
  box(-25, -18, 50, 40, '#ff5ba9')
  box(-14, 10, 8, 17, ink)
  box(5, 10, 8, 17, ink)
  for (const s of [-1, 1]) line(s * 9, -12, s * 33, -24, ink, 13)
  c.restore()
  box(0, 716, w, 365, fade(716, 365, '#080f2c00', '#080e2ada', '#060a20'))
  for (let i = 0; i < 64; i++) {
    const x = rnd() * 1030,
      y = rnd() * 920 + 170,
      sz = 5 + rnd() * 115
    line(x, y, x + sz, y - sz * 0.57, i % 4 ? '#3ccaff64' : '#ffda777a', 1 + rnd() * 3)
  }
  for (const side of [0, 1]) {
    c.save()
    if (side) {
      c.translate(w, 45)
      c.scale(-1, 1)
    }
    for (let j = 0; j < 3; j++) {
      c.beginPath()
      c.moveTo(-20, 725 + j * 54)
      c.quadraticCurveTo(121, 955 + j * 61, 533, 808 + j * 65)
      c.strokeStyle = '#080d28'
      c.lineWidth = 9 + j * 2
      c.stroke()
    }
    box(0, 888, 174, 270, '#080e25')
    box(0, 888, 174, 6, '#1965ae')
    for (let i = 0; i < 6; i++) box(14 + i * 26, 905, 15, 7, i % 3 ? '#0b788b' : '#1de7fc')
    c.restore()
  }
}
