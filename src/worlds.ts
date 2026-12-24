type Ink = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
type Sheet = HTMLCanvasElement | OffscreenCanvas;
type Paint = string | CanvasGradient;
type Random = () => number;
type Motion = (c: Ink, seconds: number) => void;
type Illustrator = (c: Ink, random: Random) => Motion | void;

const floorY = 676;
const left = -720, right = 2160, topY = -500, bottom = 1200;
const tau = Math.PI * 2;
const outline = '#090d29';
const mint = '#62faff', pink = '#ff54c8', gold = '#ffd467';

function dice(seed: number): Random {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function bitmap(w: number, h: number, paint: (c: Ink) => void): Sheet {
  const image = typeof OffscreenCanvas !== 'undefined'
    ? new OffscreenCanvas(w, h) : document.createElement('canvas');
  image.width = w;
  image.height = h;
  const c = image.getContext('2d') as Ink;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  paint(c);
  return image;
}

function place(c: Ink, x: number, y: number, sx = 1, angle = 0, sy = sx): void {
  c.save();
  c.translate(x, y);
  if (angle) c.rotate(angle);
  c.scale(sx, sy);
}

function blend(c: Ink, x: number, y: number, u: number, v: number, ...colors: string[]): CanvasGradient {
  const g = c.createLinearGradient(x, y, u, v);
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
  return g;
}

function down(c: Ink, y: number, end: number, ...colors: string[]): CanvasGradient {
  return blend(c, 0, y, 0, end, ...colors);
}

function box(c: Ink, x: number, y: number, w: number, h: number, fill: Paint, r = 0, edge?: Paint, weight = 2): void {
  c.fillStyle = fill;
  if (!r && !edge) {
    c.fillRect(x, y, w, h);
    return;
  }
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  finish(c, fill, edge, weight);
}

function finish(c: Ink, fill?: Paint, edge?: Paint, weight = 2): void {
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (edge) { c.strokeStyle = edge; c.lineWidth = weight; c.stroke(); }
}

function oval(c: Ink, x: number, y: number, rx: number, ry: number, fill: Paint, edge?: Paint, weight = 2): void {
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, tau);
  finish(c, fill, edge, weight);
}

function points(c: Ink, coords: number[]): void {
  c.beginPath();
  c.moveTo(coords[0], coords[1]);
  for (let i = 2; i < coords.length; i += 2) c.lineTo(coords[i], coords[i + 1]);
}

function poly(c: Ink, fill: Paint, coords: number[], edge?: Paint, weight = 2): void {
  points(c, coords);
  c.closePath();
  finish(c, fill, edge, weight);
}

function line(c: Ink, color: Paint, width: number, ...coords: number[]): void {
  points(c, coords);
  finish(c, undefined, color, width);
}

function art(c: Ink, d: string, fill?: Paint, edge?: Paint, weight = 2): void {
  const p = new Path2D(d);
  if (fill) { c.fillStyle = fill; c.fill(p); }
  if (edge) { c.strokeStyle = edge; c.lineWidth = weight; c.stroke(p); }
}

function halo(c: Ink, x: number, y: number, w: number, h: number, color: string): void {
  place(c, x, y, w, 0, h);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, color);
  g.addColorStop(1, 'transparent');
  box(c, -1, -1, 2, 2, g);
  c.restore();
}

function lettering(c: Ink, text: string, x: number, y: number, size: number, color: Paint, width: number, edge?: string): void {
  c.font = `900 ${size}px "Lilita One", "Arial Black", "Trebuchet MS", sans-serif`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  if (edge) {
    c.strokeStyle = edge;
    c.lineWidth = Math.max(2, size * .12);
    c.strokeText(text, x, y, width);
  }
  c.fillStyle = color;
  c.fillText(text, x, y, width);
}

function spark(c: Ink, x: number, y: number, size: number, color: string): void {
  const s = size * .22;
  poly(c, color, [x, y - size, x + s, y - s, x + size * .75, y, x + s, y + s, x, y + size, x - s, y + s, x - size * .75, y, x - s, y - s]);
}

function stars(c: Ink, r: Random, limit: number): void {
  for (let i = 0; i < 480; i++) {
    const x = left + r() * (right - left), y = topY + (limit - topY) * r();
    if (i % 13 === 0) spark(c, x, y, 2 + r() * 5, '#c9faffaf');
    else box(c, x, y, 1 + r() * 1.8, 1 + r() * 1.8, '#daf6ff91');
  }
}

function moon(c: Ink, x: number, y: number, s: number): void {
  place(c, x, y, s);
  halo(c, 0, 0, 240, 240, '#68eaff96');
  oval(c, 0, 0, 83, 83, '#97dfff1c', '#b2f8ff30');
  oval(c, 0, 0, 71, 71, down(c, -70, 70, '#fffde1', '#a6fdff'), '#faffff', 3);
  for (const [u, v, a] of [[-42, 21, 11], [-20, 43, 6], [35, -29, 15], [51, -6, 5], [8, -42, 5]]) {
    oval(c, u, v, a, a * .84, '#62b8e333');
  }
  c.restore();
}

function cloud(c: Ink, x: number, y: number, scale: number, fill: Paint, rim: string): void {
  place(c, x, y, scale);
  art(c, 'M-148 0 Q-143 -9 -92 -10 Q-83 -35 -46 -29 C-21 -77 47 -61 54 -28 Q87 -36 99 -11 Q146 -9 163 0 Z', fill);
  art(c, 'M-154 0 Q-38 -6 163 0 L116 3 H-132 Z M-98 10 H11 L-56 14 Z', rim);
  c.restore();
}

function skyline(c: Ink, r: Random, base: number, height: number, colors: string[], neon = false): void {
  for (let x = left - 45; x < right;) {
    const w = 38 + r() * 80, y = base - (r() * .72 + .28) * height;
    const shade = colors[Math.floor(r() * colors.length)];
    if (r() < .6) {
      box(c, x + w * .25, y - 17, w * .52, 20, shade);
      line(c, shade, 3, x + w / 2, y - 12, x + w / 2, y - 48);
      oval(c, x + w / 2, y - 49, 2, 2, '#ff80b9');
    }
    box(c, x, y, w, base - y + 2, shade, 3);
    box(c, x + w * .76, y + 2, w * .24, base - y, '#0f103e52');
    const light = r() < .5 ? mint : neon ? pink : gold;
    for (let j = y + 11; j < base - 8; j += 14) {
      for (let k = x + 6; k < x + w * .72 - 5; k += 12) {
        if (r() > .54) box(c, k, j, 6, 4, light + (r() < .15 ? 'c0' : '53'));
      }
    }
    if (neon) {
      line(c, light + 'a3', 3, x + 1, base - 6, x + 1, y + 1, x + w - 2, y + 1);
      if (w > 88) for (let i = 0; i < 3; i++) box(c, x + w - 11, y + 10 + i * 13, 8, 6, light);
    }
    x += w - 3;
  }
}

function sag(c: Ink, x: number, y: number, u: number, v: number, drop: number, width: number, color: string, bulbs = false): void {
  const d = `M${x} ${y} Q${(x + u) / 2} ${(y + v) / 2 + drop * 2} ${u} ${v}`;
  art(c, d, undefined, outline, width + 3);
  art(c, d, undefined, color, width);
  if (bulbs) {
    const count = Math.ceil(Math.abs(u - x) / 48);
    for (let i = 1; i < count; i++) {
      const f = i / count, bx = x + (u - x) * f, by = y + (v - y) * f + 4 * drop * f * (1 - f);
      const light = [gold, mint, pink][i % 3];
      box(c, bx - 3, by, 6, 10, outline, 2);
      halo(c, bx, by + 12, 25, 25, light + '6a');
      oval(c, bx, by + 12, 4, 6, light);
    }
  }
}

function bolt(c: Ink, x: number, y: number, size = 4): void {
  oval(c, x, y, size + 1, size + 1, '#080b22');
  oval(c, x, y - 1, size * .8, size * .8, '#7175a4');
  line(c, '#222449', 1.6, x - size * .4, y + size * .3, x + size * .4, y - size * .3 - 1);
}

function discFan(c: Ink, x: number, y: number, radius: number, light: string): void {
  halo(c, x, y, radius * 1.8, radius * 1.8, light + '58');
  oval(c, x, y, radius + 5, radius + 5, '#080e28', '#495387', 2);
  oval(c, x, y, radius, radius, '#182149', blend(c, x - radius, y - radius, x + radius, y + radius, light, '#6261fa', light), 5);
  oval(c, x, y, radius - 5, radius - 5, '#101530', light + '88');
}

function rotor(): Sheet {
  return bitmap(112, 112, c => {
    c.translate(56, 56);
    for (let i = 0; i < 7; i++) {
      c.rotate(tau / 7);
      art(c, 'M-10 -8 Q-25 -41 3 -51 Q19 -53 22 -43 Q-3 -34 8 -10Z', down(c, -51, -7, '#77e8ffbb', '#474ea6aa', '#1c2451'));
    }
    oval(c, 0, 0, 13, 13, '#1a1b44', '#5ea4dc', 3);
    oval(c, 0, 0, 6, 6, '#8efaff');
  });
}

function spin(c: Ink, blade: Sheet, x: number, y: number, size: number, angle: number): void {
  place(c, x, y, size / 56, angle);
  c.drawImage(blade, -56, -56);
  c.restore();
}

// Basement of Doom
function basementSky(c: Ink, r: Random): void {
  box(c, left, topY, right - left, 1180, down(c, -120, 340, '#101441', '#263785', '#9056bc', '#e775bb'));
  stars(c, r, 180);
  moon(c, 703, 85, .68);
  cloud(c, 610, 110, .65, '#5454ae98', '#aab8ff8a');
  cloud(c, 805, 63, .52, '#485baa88', '#b9d4ff65');
  skyline(c, r, 306, 182, ['#454598', '#484993', '#384795']);
  skyline(c, r, 319, 150, ['#171f55', '#272459', '#24275e']);
  halo(c, 707, 222, 358, 136, '#5f99ff45');
}

function noticeBoard(c: Ink): void {
  place(c, 122, 128, 1, -.078);
  box(c, -63, -63, 126, 146, '#13133899', 6);
  box(c, -62, -69, 124, 141, '#858bc5', 6, outline, 5);
  box(c, -62, -69, 124, 132, down(c, -44, 62, '#fff3cd', '#b1c4e8'), 6);
  box(c, -62, -69, 124, 40, '#d33f72', 6);
  lettering(c, 'FRIDAY', 0, -46, 23, '#ffedd0', 110);
  lettering(c, '13', 0, 17, 72, '#3e3667', 96);
  art(c, 'M35 63 L62 39 V63Z', '#6c7ba8');
  for (const x of [-39, 38]) box(c, x - 4, -81, 8, 22, '#bccae6', 4, outline, 2);
  c.restore();

  place(c, 306, 126, 1, .046);
  box(c, -107, -68, 222, 152, '#080e29a6', 7);
  box(c, -111, -75, 222, 151, down(c, -75, 75, '#f3c86a', '#8c4e5e', '#e6995e'), 6, outline, 5);
  box(c, -101, -64, 202, 129, '#ffe3ad', 2, '#502c49', 5);
  box(c, -92, -56, 184, 110, '#f5deb1', 2, '#b77d62', 2);
  lettering(c, 'Employee', 0, -34, 26, '#533451', 169);
  lettering(c, 'of the Last', 0, -8, 17, '#895463', 164);
  lettering(c, '15 Minutes', 0, 16, 24, '#533451', 166);
  line(c, '#b4806d', 2, -72, 42, 25, 42);
  art(c, 'M-57 44 q13 -24 11 -4 q10 -12 9 0 l18 -2', undefined, '#674768', 2);
  poly(c, '#ad345d', [46, 41, 41, 71, 53, 65, 64, 73, 68, 43]);
  oval(c, 57, 40, 16, 16, '#ffd569', '#ba7742', 3);
  spark(c, 57, 40, 11, '#fc9a49');
  c.restore();

  place(c, 1110, 128, 1, -.025);
  box(c, -139, -74, 282, 164, '#0a0f2f99', 9);
  box(c, -141, -80, 282, 161, '#7185bc', 8, outline, 6);
  box(c, -132, -72, 264, 143, down(c, -72, 75, '#d4ecec', '#a4bfd3'), 4, '#4b5185', 3);
  lettering(c, 'Days Since Last', 0, -46, 23, '#303558', 227);
  lettering(c, 'Incident:', -48, 1, 27, '#303558', 139);
  lettering(c, '0', 74, 14, 77, '#dd3260', 67);
  art(c, 'M39 49 Q67 42 106 46 M41 54 L95 51', undefined, '#c73360', 3);
  for (let i = 0; i < 4; i++) line(c, '#50698a91', 3, -99 + i * 14, 29, -101 + i * 14, 49);
  line(c, '#50698a91', 3, -107, 47, -49, 32);
  box(c, -114, 69, 226, 10, '#4a5277', 3);
  box(c, 18, 63, 54, 7, '#e24973', 3);
  box(c, -79, 59, 57, 13, '#303755', 4);
  for (const x of [-121, 121]) oval(c, x, -61, 5, 5, '#fd577c');
  c.restore();

  place(c, 1353, 130, 1, .09);
  box(c, -89, -44, 185, 108, '#0a0d2d83', 2);
  poly(c, down(c, -56, 50, '#fff19b', '#ffc55d'), [-95, -54, 92, -54, 92, 39, 75, 54, -95, 54]);
  poly(c, '#e89346', [74, 54, 76, 36, 92, 39]);
  box(c, -31, -62, 62, 21, '#fff1c795', 2);
  lettering(c, 'Password:', 0, -16, 21, '#593351', 162);
  lettering(c, 'DefinitelyNotPassword', 0, 13, 17, '#553259', 175);
  line(c, '#aa5851', 2, -73, 28, 67, 25);
  c.restore();
}

function gamingRig(c: Ink, x: number, y: number): void {
  place(c, x, y);
  box(c, -79, -232, 156, 243, '#090e26', 11, outline, 5);
  box(c, -75, -237, 150, 238, down(c, -236, 0, '#414379', '#151935'), 11, outline, 5);
  box(c, -64, -221, 96, 206, '#0b1532', 8, '#716ad0', 2);
  box(c, 41, -224, 22, 212, '#10112c', 6);
  box(c, 48, -216, 6, 193, down(c, -218, -20, pink, '#776bff', mint), 3);
  for (let i = 0; i < 3; i++) discFan(c, -16, -186 + 68 * i, 26, [pink, '#a285ff', mint][i]);
  for (let i = 0; i < 5; i++) box(c, -58 + i * 12, -12, 7, 3, '#9394df', 1);
  oval(c, 52, -232, 4, 3, mint);
  line(c, '#998afd', 3, -65, -235, 62, -235);
  c.restore();
}

function monitor(c: Ink, x: number, y: number, progress: boolean, r: Random): void {
  place(c, x, y);
  halo(c, 0, -102, 228, 181, progress ? '#305dfa75' : '#962aca77');
  poly(c, '#191e42', [-17, -48, 17, -48, 21, -8, 66, 1, -66, 1, -21, -8], outline, 4);
  box(c, -126, -188, 252, 150, '#282952', 10, outline, 6);
  box(c, -116, -178, 232, 124, down(c, -178, -54, '#113666', '#192050'), 5, '#090f2c', 4);
  box(c, -115, -177, 230, 14, '#6454c2', 3);
  for (let i = 0; i < 3; i++) oval(c, -105 + i * 10, -170, 3, 3, [pink, gold, mint][i]);
  if (progress) {
    lettering(c, '99%', 0, -126, 37, '#a2faff', 160);
    box(c, -87, -101, 174, 18, '#11133b', 4, '#65bbfe', 2);
    for (let i = 0; i < 20; i++) box(c, -82 + i * 8.15, -97, 6, 10, i < 13 ? '#47dffe' : '#b07bff', 1);
    lettering(c, 'Almost there…', 0, -69, 12, '#86a9f8', 165);
  } else {
    for (let j = 0; j < 11; j++) {
      const start = -102 + (j % 4) * 7;
      box(c, start, -153 + j * 8, 13 + r() * 52, 4, [mint, pink, '#ad87ff'][j % 3] + 'a0', 2);
    }
    for (let i = 0; i < 17; i++) box(c, 12 + i * 5, -77, 3, -9 - r() * 54, '#bd71eb');
  }
  poly(c, '#b6faff0c', [-114, -55, -46, -177, 20, -177, -41, -55]);
  box(c, 96, -47, 10, 3, mint, 1);
  poly(c, '#101433', [-100, -9, 82, -9, 99, 5, -118, 5], outline, 3);
  for (let j = 0; j < 2; j++) for (let i = 0; i < 18; i++) box(c, -94 + i * 10 - j * 5, -6 + j * 5, 8, 3, i < 8 ? '#615eab' : '#448eb7');
  c.restore();
}

function den(c: Ink, r: Random): Motion {
  const wall = down(c, -180, 676, '#0d1337', '#283368', '#333060', '#1a204c', '#0d1435');
  for (let y = -505; y < 680; y += 49) {
    for (let x = left - 131 + (y % 2 ? 64 : 0); x < right; x += 131) {
      if (y < 277 && x < 935 && x + 131 > 449) continue;
      box(c, x, y, 132, 50, wall);
      box(c, x + 2, y + 1, 127, 46, r() > .5 ? '#9689ff0b' : '#07092413', 5);
      line(c, '#0c143c55', 2, x, y + 47, x + 128, y + 47, x + 128, y + 4);
    }
  }
  // The cutout exposes the independently scrolling skyline.
  box(c, 310, -500, 140, 800, wall);
  box(c, 934, -500, 144, 800, wall);
  box(c, 310, 276, 768, 51, wall);
  box(c, 431, -500, 522, 798, '#425593', 8, outline, 6);
  c.clearRect(449, -500, 485, 776);
  poly(c, '#b8faff14', [472, 276, 678, -40, 753, -40, 546, 276]);
  poly(c, '#b8faff14', [573, 276, 782, -40, 797, -40, 592, 276]);
  for (const x of [586, 809]) {
    box(c, x, -500, 13, 781, '#171d48');
    box(c, x + 10, -500, 3, 770, '#6485d4');
  }
  box(c, 447, 198, 488, 11, '#192249');
  box(c, 417, 279, 550, 21, down(c, 279, 300, '#8695e3', '#364183', '#11163c'), 4, outline, 3);
  for (let i = 0; i < 6; i++) {
    const yy = -53 + i * 15;
    poly(c, '#333965', [432, yy, 948, yy + 9, 944, yy + 23, 426, yy + 14], outline, 2);
    line(c, '#6974b0', 2, 434, yy + 12, 940, yy + 21);
  }
  line(c, '#9b99d0', 2, 922, 32, 922, 148);
  oval(c, 922, 153, 4, 7, '#fdc977');
  poly(c, down(c, 282, 646, '#638afa35', '#376fff00'), [451, 294, 919, 294, 1156, 659, 239, 659]);
  for (const x of [-670, -340, 1470, 1780]) {
    box(c, x, -500, 289, 1167, '#151938', 4, outline, 6);
    for (let y = -432; y < 600; y += 138) {
      for (let i = 0; i < 10; i++) {
        const h = 56 + r() * 49;
        box(c, x + 14 + 26 * i, y - h, 24, h, ['#354778', '#734983', '#3d7293', '#654477'][i % 4], 3, outline, 2);
        box(c, x + 18 + 26 * i, y - h + 10, 16, 6, '#b9bdcf63');
      }
      box(c, x, y, 289, 16, '#413968', 3, outline, 4);
    }
  }
  const rgb = blend(c, 0, 0, 1440, 0, pink, '#705cff', mint, '#8263ff', pink);
  box(c, left, -500, right - left, 518, '#111531');
  box(c, left, 12, right - left, 15, '#141731', 4);
  box(c, left, 15, right - left, 5, rgb, 2);
  box(c, left, 20, right - left, 43, down(c, 20, 63, '#a76afa41', '#9f48ef00'));
  for (const [x, color] of [[55, pink], [718, mint], [1410, pink]] as const) halo(c, x, 18, 346, 64, color + '52');
  noticeBoard(c);
  const rays = down(c, 301, 641, '#9adfff28', '#7ac6ff00');
  for (const [x, w] of [[459, 122], [596, 49], [659, 145], [824, 108]]) {
    poly(c, rays, [x, 301, x + w, 301, x + w + 176, 641, x + 110, 641]);
  }
  for (const x of [525, 879]) {
    box(c, x, 346, 46, 53, '#596499', 6, '#222752', 3);
    for (const y of [362, 382]) {
      oval(c, x + 23, y, 9, 9, '#22294e');
      line(c, '#8492c7', 2, x + 20, y - 2, x + 20, y + 2);
    }
  }
  sag(c, 548, 382, 366, 492, 81, 5, '#161b40');
  sag(c, 902, 382, 1152, 421, 123, 6, '#151833');
  sag(c, 901, 362, 1282, 317, 83, 3, '#463976');
  box(c, left, 625, right - left, 53, '#111333');
  box(c, left, 625, right - left, 5, '#48467b');
  for (const x of [-680, 938]) {
    const end = x < 0 ? 520 : 2120;
    halo(c, x < 0 ? 189 : 1255, 547, 448, 180, x < 0 ? '#305effaa' : '#c533e495');
    for (let leg = x + 20; leg < end - 12; leg += 280) box(c, leg, 529, 23, 150, '#171630', 3, outline, 3);
    sag(c, end - 260, 526, end - 34, 522, 106, 5, '#303155');
    sag(c, end - 274, 526, end - 59, 531, 83, 3, '#503c7e');
    box(c, x, 515, end - x, 32, down(c, 515, 547, '#574880', '#231f47'), 5, outline, 5);
    box(c, x + 3, 526, end - x - 6, 4, rgb, 2);
  }
  for (const x of [94, 1359]) {
    halo(c, x, 369, 223, 238, '#8455ffad');
    gamingRig(c, x, 512);
    halo(c, x - 16, 334, 91, 91, '#ff2dcf42');
    halo(c, x - 16, 456, 111, 102, '#1eeaff41');
  }
  monitor(c, 312, 511, true, r);
  monitor(c, 1126, 511, false, r);
  for (const [x, y, color] of [[224, 453, '#ffc468'], [269, 461, '#ea71b5'], [1207, 447, '#91edb4']] as const) {
    place(c, x, y, 1, r() * .3 - .15);
    box(c, -18, -10, 36, 37, color, 1);
    for (let i = 0; i < 3; i++) box(c, -12, -2 + i * 6, 15 + r() * 10, 2, '#46264880');
    c.restore();
  }
  const blade = rotor();
  const dust = Array.from({ length: 29 }, () => [458 + r() * 536, 308 + r() * 203, r() * tau]);
  return (ctx, t) => {
    for (const x of [78, 1343]) for (let i = 0; i < 3; i++) spin(ctx, blade, x, 326 + i * 68, 21, t * 2.5 + i);
    ctx.globalAlpha = .45 + .4 * Math.sin(t * 3);
    box(ctx, 225, 410, 173, 18, '#7cf9ff52', 4);
    for (const [x, y, a] of dust) {
      ctx.globalAlpha = .25 + .21 * Math.sin(a + t * .64);
      box(ctx, x + 9 * Math.cos(a + t * .28), y + 21 * Math.sin(a + t * .33), 2, 2, '#b9faff');
    }
  };
}

function chair(c: Ink, x: number, color: string, mirror: number): void {
  place(c, x, 669, mirror, 0, 1);
  line(c, outline, 14, 0, -47, 0, -12, -54, -2);
  line(c, outline, 12, 0, -13, 49, -2);
  for (const k of [-52, 0, 47]) oval(c, k, 0, 9, 8, '#11132d', outline, 3);
  art(c, 'M-65 -59 L-71 -77 L-47 -101 L-68 -194 L-46 -239 Q-39 -249 0 -247 L28 -237 L51 -193 L36 -151 L44 -95 L73 -80 L62 -56Z', down(c, -244, -56, '#444378', '#232247', '#10152e'), outline, 6);
  art(c, 'M-55 -190 L-37 -232 L-17 -235 L-33 -185 L-23 -103 L-41 -112Z M28 -218 L40 -192 L25 -156 L28 -114 L14 -107 L10 -168Z', color);
  art(c, 'M-18 -210 L17 -210 L12 -197 L-22 -197Z', outline, '#606396', 2);
  box(c, -67, -85, 139, 26, '#252549', 10, outline, 5);
  line(c, color, 4, -58, -78, 52, -78);
  line(c, outline, 9, 52, -78, 56, -119, 75, -119);
  art(c, 'M-61 -194 L-44 -232 Q-39 -245 1 -242 L22 -235', undefined, '#9589de', 3);
  art(c, 'M-56 -146 L-49 -110 L-23 -93 H13 L31 -112', undefined, '#161633', 4);
  if (mirror === 1) {
    art(c, 'M-67 -184 C-75 -263 24 -294 19 -202', undefined, outline, 13);
    art(c, 'M-68 -191 C-72 -256 16 -290 17 -208', undefined, '#9b61ce', 4);
    for (const u of [-66, 18]) {
      box(c, u - 10, -213, 22, 43, '#30295e', 10, outline, 4);
      line(c, pink, 3, u, -203, u, -186);
    }
  }
  c.restore();
}

function clutter(c: Ink): void {
  for (let i = 0; i < 3; i++) {
    place(c, 116 + i * 3, 660 - i * 21, 1, i % 2 ? .055 : -.03);
    poly(c, '#bf7158', [-96, -10, 67, -10, 94, -23, 94, -3, 70, 10, -96, 10], outline, 4);
    poly(c, '#f3b974', [-96, -10, -65, -24, 94, -24, 68, -10], outline, 3);
    box(c, -65, -5, 65, 8, '#ac3149', 1);
    for (let k = 0; k < 4; k++) box(c, 13 + k * 12, -4, 8, 7, '#ebbf87');
    c.restore();
  }
  art(c, 'M57 576 Q81 562 105 569 L172 598 L87 602 L88 612 Q83 622 79 607 L74 595Z', '#ffbd4b', '#6a324b', 3);
  art(c, 'M56 574 Q59 591 77 598', undefined, '#b96138', 11);
  for (const x of [86, 107, 129]) oval(c, x, x === 107 ? 581 : 590, 8, 4, '#be3544');
  place(c, 246, 639, .91, .11);
  box(c, -19, -33, 38, 70, '#db3f75', 8, outline, 4);
  oval(c, 0, -31, 18, 4, '#bec5df');
  oval(c, 3, -32, 8, 2, outline);
  poly(c, gold, [-1, -19, 11, -19, 4, -4, 13, -4, -6, 21, -2, 4, -13, 4]);
  c.restore();
  art(c, 'M1156 672 Q1149 644 1191 640 Q1195 610 1237 601 Q1255 572 1293 587 Q1321 566 1349 606 Q1404 609 1420 672Z', '#623d87', outline, 5);
  art(c, 'M1199 646 Q1230 583 1304 615 L1350 630 L1344 651 L1301 644 L1295 674 H1190Z', '#30749c', outline, 4);
  art(c, 'M1242 615 Q1231 641 1202 648 M1285 633 Q1273 639 1273 661 M1323 596 Q1327 607 1350 611', undefined, '#232b64', 5);
  art(c, 'M1266 584 L1296 590 L1281 631 Q1246 650 1239 631 Q1233 620 1257 617Z', '#d1cee1', outline, 4);
  line(c, '#e85386', 4, 1263, 594, 1291, 601);
  line(c, '#e85386', 4, 1262, 602, 1288, 608);
  art(c, 'M359 663 C435 616 535 689 585 642 S607 598 605 579 M879 676 C816 629 1009 621 1013 669', undefined, '#090e24', 7);
  place(c, 605, 578, 1, -.33);
  box(c, -8, -24, 16, 16, '#8891bb', 2, outline, 3);
  box(c, -12, -14, 24, 22, '#302d59', 4, outline, 4);
  line(c, '#8c7edd', 2, -6, -6, 6, -6);
  c.restore();
}

function denFront(c: Ink): void {
  sag(c, -100, -37, 465, -63, 86, 7, '#262449');
  sag(c, 931, -70, 1488, -9, 68, 5, '#332452');
  sag(c, 1110, -31, 1570, -40, 57, 4, '#271a48');
  chair(c, 422, '#764d9b', 1);
  chair(c, 1042, '#2c7798', -1);
  clutter(c);
  halo(c, 60, 532, 236, 176, '#434bff2b');
  halo(c, 1394, 535, 217, 191, '#ff40c522');
}

// Phishing Pier and Ransom Island share a broken, reflected horizon.
function sea(c: Ink, r: Random, y: number, sun: number, warm: boolean): void {
  box(c, left, y, right - left, 680 - y, down(c, y, 683, ...(warm ? ['#ba5689', '#594582', '#224679', '#0d2548'] : ['#337d9e', '#20467f', '#1a3164', '#0a1d40'])));
  for (let i = 0; i < 940; i++) {
    const k = r(), x = left + r() * (right - left);
    box(c, x, y + k * (677 - y), 6 + r() * (34 + 88 * k), 1 + r() * 2.4, i % 3 ? '#8ae9fd22' : '#071b4f50', 2);
  }
  for (const [x, color] of [[sun, warm ? '#ffbb72' : '#92faff'], [290, '#ff88a5'], [1210, '#ffc861']] as const) {
    halo(c, x, y + 80, 146, 260, color + '2c');
    for (let i = 0; i < 85; i++) {
      const f = r();
      box(c, x + (r() - .5) * (75 + 190 * f) - 20, y + f * 237, 6 + r() * 57, 1 + r() * 3, color + (i % 3 ? '68' : '32'), 2);
    }
  }
}

function glitter(x: number, y: number, warm: boolean): Motion {
  return (c, t) => {
    for (let i = 0; i < 39; i++) {
      const phase = t * 1.8 + i * 21;
      c.globalAlpha = .28 + .27 * Math.sin(phase);
      box(c, x + Math.sin(i * 44) * 125 + Math.sin(phase) * 9, y + (i * 51) % 198, 7 + i % 14, 2, warm ? '#ffda94' : '#afffff');
    }
  };
}

function harbor(c: Ink, r: Random): Motion {
  box(c, left, topY, right - left, 1180, down(c, -180, 390, '#0b1540', '#262678', '#225e98', '#42bec7'));
  stars(c, r, 315);
  moon(c, 811, 115, 1.12);
  for (let i = 0; i < 16; i++) cloud(c, left + r() * 2880, 65 + r() * 201, .4 + r() * .92, '#4645979e', '#93a7ef80');
  cloud(c, 953, 168, .96, '#49519aa8', '#aeceffb8');
  for (let i = 0; i < 2; i++) {
    for (let x = left - 40; x < right; x += 121) {
      const h = 70 + r() * 91 - i * 50;
      poly(c, i ? '#254579' : '#336494', [x - 120, 401, x - 18, 391 - h * .74, x + 30, 391 - h, x + 82, 400 - h * .63, x + 182, 401]);
    }
  }
  skyline(c, r, 388, 91, ['#153262', '#1b3665', '#1f4276']);
  place(c, 1044, 383);
  poly(c, blend(c, 0, -221, -422, -117, '#fff5af94', '#ffe29d00'), [0, -223, -422, -213, -422, -84, 0, -199]);
  poly(c, '#c8d5de', [-35, 0, -18, -196, 18, -196, 35, 0], outline, 4);
  for (let i = 0; i < 3; i++) {
    const y = -36 - i * 62, w = 32 - i * 5;
    poly(c, '#b53d62', [-w, y, -w + 3, y - 29, w - 3, y - 43, w, y - 14]);
  }
  poly(c, '#24315975', [6, -195, 18, -195, 34, 0, 10, 0]);
  box(c, -21, -232, 42, 36, '#ffdf86', 3, outline, 4);
  line(c, outline, 4, -6, -230, -6, -196, 7, -196, 7, -230);
  box(c, -34, -198, 68, 9, '#363656', 3, outline, 3);
  poly(c, '#b44a77', [-30, -235, 0, -258, 30, -235], outline, 4);
  line(c, outline, 3, 0, -258, 0, -275);
  halo(c, 0, -213, 85, 77, '#ffe896b0');
  c.restore();
  sea(c, r, 388, 811, false);
  return glitter(812, 395, false);
}

function boat(c: Ink, x: number, y: number, size: number, side: number): void {
  place(c, x, y, side * size, 0, size);
  oval(c, 0, 4, 126, 10, '#0c1d4690');
  for (let i = 0; i < 8; i++) {
    const w = 105 - i * 9, v = 8 + i * 7;
    const shift = Math.sin(i * 5) * 29;
    line(c, i % 2 ? '#a3edff62' : '#122554a3', 3, shift - w, v, shift + w, v);
  }
  line(c, '#1c2048', 6, -16, -20, -16, -217);
  poly(c, '#ee6586', [-16, -214, 40, -201, -16, -190], outline, 3);
  art(c, 'M-8 -186 Q87 -86 97 -48 L-8 -48Z', down(c, -180, -47, '#e6ddcd', '#7699c8'), '#283663', 4);
  art(c, 'M-25 -158 Q-85 -69 -98 -52 H-25Z', '#7197be', '#283663', 4);
  art(c, 'M-5 -112 L32 -89 L55 -109 M-5 -99 L32 -77 L60 -97', undefined, '#45639c', 4);
  poly(c, '#993d6c', [-118, -44, 124, -44, 90, -5, 58, 1, -85, 0], outline, 5);
  poly(c, '#263662', [-111, -29, 113, -29, 83, -1, -84, -1], outline, 3);
  line(c, '#ffba79', 4, -116, -40, 119, -40);
  for (let i = -3; i < 4; i++) oval(c, i * 23, -19, 5, 5, '#ffda8e', outline, 2);
  c.restore();
}

function envelope(c: Ink): void {
  box(c, 5, 5, 94, 60, down(c, 6, 64, '#ffefbf', '#9bd9ea'), 6, '#162a5f', 5);
  line(c, '#6499b7', 3, 8, 61, 44, 30, 59, 30, 94, 61);
  art(c, 'M7 10 L45 41 Q52 46 59 41 L97 10', '#ffe8ae', '#5479a8', 3);
  oval(c, 52, 40, 13, 13, '#df456c', '#a32857', 2);
  lettering(c, '@', 52, 40, 18, '#fff1c6', 22);
}

function pierBoats(c: Ink): Motion {
  boat(c, 509, 417, .47, -1);
  boat(c, 1180, 473, .9, 1);
  boat(c, 297, 498, 1.05, -1);
  boat(c, 1686, 451, .74, 1);
  boat(c, -288, 456, .91, -1);
  const mail = bitmap(104, 70, envelope);
  const letters = [[-236, 458, .9], [327, 247, .69], [473, 160, .77], [613, 447, .57], [962, 287, .55], [1144, 229, .79], [1068, 533, .91], [1527, 283, .93]];
  return (ctx, t) => {
    for (const [x, y, s] of letters) {
      place(ctx, x + Math.cos(t * .56 + x) * 10, y + Math.sin(t * 1.25 + x) * 7, s, Math.sin(x) * .29 + Math.sin(t + x) * .08);
      ctx.drawImage(mail, -52, -35);
      ctx.restore();
    }
  };
}

function post(c: Ink, x: number, y: number, r: Random): void {
  box(c, x - 21, y, 42, 689 - y, blend(c, x - 21, y, x + 21, y, '#5e4362', '#9b686c', '#442f54', '#382746'), 7, outline, 5);
  for (let i = 0; i < 7; i++) {
    const u = x - 17 + 5 * i;
    line(c, '#3f244994', 2, u, y + 16, u + r() * 5, y + (676 - y) * .6, u, 676);
  }
  oval(c, x, y, 21, 7, '#c08a76', outline, 4);
  oval(c, x, y, 11, 3, '#995c65');
  for (let i = 0; i < 3; i++) {
    line(c, '#30203c', 10, x - 23, y + 22 + i * 8, x + 22, y + 18 + i * 8);
    line(c, '#be8965', 6, x - 23, y + 21 + i * 8, x + 22, y + 17 + i * 8);
  }
}

function prize(c: Ink, x: number, y: number, angle: number, first: string, second: string): void {
  place(c, x, y, 1, angle);
  for (const u of [-88, 88]) line(c, outline, 6, u, -52, u, -240);
  halo(c, 0, 0, 226, 134, '#ff428c5c');
  box(c, -136, -58, 272, 126, '#491e50', 18, outline, 6);
  box(c, -136, -66, 272, 124, down(c, -66, 58, '#ffbb58', '#dd425d', '#9f2352'), 18, outline, 4);
  box(c, -120, -52, 240, 95, '#661952', 10, '#ffc362', 3);
  for (let i = -5; i <= 5; i++) for (const v of [-58, 50]) oval(c, i * 23, v, 3, 3, '#fff9ab');
  lettering(c, first, 0, -22, 35, '#ffec85', 223, '#401439');
  lettering(c, second, 0, 17, 23, '#fffad6', 218);
  spark(c, 122, -51, 15, '#ffffe5');
  c.restore();
}

function pierFront(c: Ink, r: Random): void {
  for (const x of [-690, -399, -108, 183, 1253, 1544, 1835, 2126]) {
    post(c, x, 516, r);
    if (x !== 183) sag(c, x, 549, x + 291, 549, 65, 7, '#a17462');
  }
  for (const x of [24, 1418]) post(c, x, -181, r);
  sag(c, 20, -21, 693, -49, 85, 4, '#2b2451', true);
  sag(c, 690, -49, 1418, -18, 74, 4, '#2b2451', true);
  prize(c, 192, 132, -.095, 'FREE CRUISE!', 'CLICK TO CLAIM');
  prize(c, 1253, 128, .077, 'YOU WON!', '$1,000,000');
  line(c, '#9aabce', 2, 401, 44, 401, 186);
  art(c, 'M401 185 V206 C401 230 371 230 371 205 L377 210', undefined, '#b0d5e4', 5);
  for (const x of [-520, 58, 1310, 1780]) {
    box(c, x, 560, 130, 119, '#8b5660', 4, outline, 5);
    for (let i = 0; i < 5; i++) box(c, x + 9 + i * 23, 569, 20, 102, '#643e58', 2, outline, 2);
    line(c, outline, 18, x + 10, 666, x + 120, 575);
    line(c, '#a76b59', 12, x + 10, 666, x + 120, 575);
  }
  oval(c, 107, 590, 56, 56, '#12234a', outline, 6);
  oval(c, 107, 590, 44, 44, '#34375d', '#f26655', 22);
  for (let i = 0; i < 4; i++) {
    place(c, 107, 590, 1, .54 + i * tau / 4);
    box(c, -10, -55, 20, 23, '#f7deb4', 3);
    c.restore();
  }
  for (let i = 0; i < 4; i++) oval(c, 1293, 665 - i * 11, 70 - i * 4, 10, '#513450', '#c1855e', 6);
}

// Dodgy Data Center
function rack(c: Ink, x: number, y: number, scale: number, side: number, r: Random): void {
  place(c, x, y, scale * side, 0, scale);
  const light = side > 0 ? mint : '#e878ff';
  poly(c, '#111735', [0, 0, 200, 0, 276, 91, 276, 530, 200, 600, 0, 600], outline, 6);
  poly(c, '#20295c', [199, 0, 276, 91, 276, 530, 199, 600], outline, 5);
  for (let i = 0; i < 19; i++) {
    const v = 27 + i * 30;
    line(c, '#0f1638', 7, 212, v, 263, 90 + v * .71);
    line(c, '#34417b', 2, 212, v - 4, 263, 86 + v * .71);
  }
  box(c, 0, 0, 205, 600, blend(c, 0, 0, 198, 0, '#222b62', '#35396b', '#1e2550'), 6, outline, 6);
  box(c, 11, 17, 182, 555, '#090f2a', 3, '#525993', 3);
  for (let k = 0; k < 12; k++) {
    const v = 25 + k * 45;
    box(c, 17, v, 169, 40, down(c, v, v + 40, '#30335c', '#161d3c'), 4, '#070c20', 2);
    for (let i = 0; i < 10; i++) box(c, 27 + 8 * i, v + 7, 5, 25, '#0a112c', 2);
    for (let i = 0; i < 6; i++) {
      box(c, 117 + i * 10, v + 9, 7, 5, r() < .4 ? light : '#445176', 1);
      box(c, 117 + i * 10, v + 23, 7, 5, r() < .22 ? gold : '#222848', 1);
    }
    line(c, '#4a517c', 2, 20, v + 2, 181, v + 2);
  }
  box(c, 197, 20, 5, 550, down(c, 20, 570, light, '#435bcc', light), 3);
  line(c, light + '97', 3, 273, 98, 273, 523);
  if (scale > .54) {
    art(c, 'M127 82 C238 109 79 184 150 268 S215 379 144 444', undefined, '#0c1438', 9);
    art(c, 'M127 82 C238 109 79 184 150 268 S215 379 144 444', undefined, '#56589d', 4);
  }
  c.restore();
}

function aisle(c: Ink, r: Random): void {
  box(c, left, topY, right - left, 1180, down(c, -200, 690, '#060d25', '#131940', '#383575', '#141a3d'));
  for (let i = -7; i < 8; i++) line(c, '#080d26', 12, 720, 360, 720 + i * 350, -500);
  for (let i = 0; i < 12; i++) {
    const f = Math.pow(.73, i), y = 355 - 720 * f;
    box(c, 720 - 1280 * f, y, 2560 * f, 29 * f, '#1b2350', 4, outline, 4 * f);
    box(c, 720 - 320 * f, y, 640 * f, 20 * f, '#aeefff', 3);
    halo(c, 720, y + 9 * f, 459 * f, 59 * f, '#62efff91');
  }
  for (const sign of [-1, 1]) {
    poly(c, sign < 0 ? '#4cd5fb' : '#da7bff', [720 + sign * 58, 356, 720 + sign * 896, -500, 720 + sign * 965, -500, 720 + sign * 64, 356]);
  }
  poly(c, down(c, 410, 676, '#57538c', '#182048'), [720, 360, 1920, 676, -480, 676]);
  for (let x = -410; x < 1900; x += 152) line(c, '#121a41', 3, 720, 365, x, 676);
  for (const y of [428, 453, 493, 553, 631]) line(c, '#859bec49', 3, 0, y, 1440, y);
  box(c, 627, 269, 186, 175, '#222958', 5, '#79baff', 4);
  box(c, 644, 287, 152, 155, '#394476', 3, outline, 5);
  line(c, outline, 4, 720, 288, 720, 441);
  for (let n = 9; n >= 0; n--) {
    const f = .73 * Math.pow(.83, n);
    for (const sign of [-1, 1]) rack(c, 720 - sign * 804 * f, 362 - f * 374, f, sign, r);
  }
  halo(c, 720, 350, 567, 480, '#4353b8a6');
  halo(c, 720, 370, 222, 257, '#6dd3ff68');
}

function servers(c: Ink, r: Random): Motion {
  const lamps: number[][] = [];
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const s = .91 + i * .26;
      const x = 720 - sign * 802 * s, y = 361 - 374 * s;
      rack(c, x, y, s, sign, r);
      if (i === 0) for (let row = 0; row < 12; row++) {
        for (const col of [3, 4, 5]) {
          lamps.push([x + sign * s * (120 + col * 10), y + s * (34 + row * 45 + 14 * (col % 2)), r() * tau]);
        }
      }
    }
  }
  for (let i = 0; i < 8; i++) sag(c, 60 + i * 12, -224 + i * 11, 1320 + i * 25, -210, 227 + i * 8, 9, ['#343565', '#243062', '#704285', '#2a6690'][i % 4]);
  for (const x of [470, 970]) box(c, x, -40, 17, 91, '#191b39', 4, outline, 3);
  for (const x of [328, 1116]) {
    line(c, '#263257', 13, x, 4, x, 197);
    line(c, '#68769c', 3, x + 4, 3, x + 4, 191);
  }
  return (ctx, t) => {
    for (const [x, y, phase] of lamps) {
      ctx.globalAlpha = .5 + .48 * Math.sin(t * 4 + phase);
      box(ctx, x - 3, y, 6, 4, x < 720 ? mint : pink);
    }
  };
}

function machineFront(c: Ink, r: Random): Motion {
  const columns = [-696, -486, -276, -66, 1296, 1506, 1716, 1926, 2136];
  const blade = rotor();
  for (const x of columns) {
    box(c, x, -500, 205, 1178, '#171d40', 7, outline, 8);
    box(c, x + 10, -500, 185, 1174, '#222854', 4, '#464579', 3);
    for (let j = -460; j < 646; j += 172) {
      box(c, x + 22, j, 161, 165, '#0b122d', 7, '#424a79', 3);
      for (let i = 0; i < 13; i++) box(c, x + 31, j + 11 + 11 * i, 139, 6, '#2b3664', 2);
    }
    box(c, x + 12, 275, 181, 335, '#202852', 10, outline, 5);
    for (const y of [364, 521]) {
      discFan(c, x + 103, y, 61, x < 720 ? mint : pink);
      if (x < -276 || x > 1506) spin(c, blade, x + 103, y, 54, y);
    }
    for (let i = 0; i < 9; i++) box(c, x + 24 + i * 18, 629, 11, 8, r() > .25 ? '#8ed4ea' : '#da62bd', 2);
    for (const y of [283, 601]) for (const u of [24, 180]) bolt(c, x + u, y);
  }
  place(c, 230, 134, 1, -.081);
  box(c, -116, -93, 239, 202, '#090f27a0', 4);
  box(c, -120, -99, 240, 199, down(c, -99, 95, '#fff0be', '#dbba98'), 4, outline, 4);
  box(c, -111, -90, 222, 181, '#291d4a', 3);
  lettering(c, 'THERE IS', 0, -68, 26, '#f8dfaa', 202);
  lettering(c, 'NO CLOUD', 0, -37, 33, '#ff6974', 206);
  art(c, 'M-36 41 Q-65 20 -34 8 Q-17 -22 9 0 Q36 -11 37 10 Q64 26 36 41Z', '#b3dffc');
  line(c, '#fd5361', 8, -47, -6, 48, 49);
  lettering(c, "IT'S JUST SOMEONE ELSE'S", 0, 60, 12, '#ffdda5', 203);
  lettering(c, 'COMPUTER', 0, 78, 18, '#ffdda5', 195);
  for (const x of [-97, 97]) box(c, x - 22, -105, 44, 23, '#9dbace99', 2);
  c.restore();
  place(c, 1208, 125, 1, .055);
  box(c, -99, -56, 198, 112, '#263361', 7, outline, 6);
  box(c, -91, -48, 182, 96, '#101637', 4, '#b680ff', 2);
  lettering(c, 'RACK 03', 0, -12, 32, '#cfadff', 166);
  for (let x = -77; x < 74; x += 24) poly(c, '#ffbc55', [x, 30, x + 10, 15, x + 23, 15, x + 13, 30]);
  c.restore();
  for (let i = 0; i < 5; i++) {
    const d = `M-85 ${560 + i * 19} C142 ${540 + i * 26} 129 ${719 - i * 7} ${435 + i * 69} 676`;
    art(c, d, undefined, outline, 13);
    art(c, d, undefined, ['#166a85', '#393e87', '#8a3e85'][i % 3], 6);
  }
  return (ctx, t) => {
    for (const x of [-173, 37, 1399, 1609]) for (const y of [364, 521]) spin(ctx, blade, x, y, 54, t * 1.84 + y);
  };
}

// Ransom Island
function islandSky(c: Ink, r: Random): Motion {
  box(c, left, topY, right - left, 1180, down(c, -205, 450, '#140e40', '#5f2c84', '#ca438e', '#ff775f', '#ffd476'));
  stars(c, r, 112);
  halo(c, 574, 182, 320, 320, '#ffb446be');
  oval(c, 574, 174, 98, 98, down(c, 76, 260, '#fffdb4', '#ffb967'));
  for (let i = 0; i < 6; i++) box(c, 466, 185 + i * 14, 216, 2 + i, '#f67b68');
  for (let i = 0; i < 18; i++) cloud(c, left + r() * 2880, 56 + r() * 231, .53 + r() * 1.25, '#9c387e9c', '#ffaf74a6');
  cloud(c, 381, 212, 1.1, '#cd5385', '#ffa663');
  for (let i = 0; i < 2; i++) for (let x = left; x < right; x += 167) {
    const v = 259 + r() * 72 + 61 * i;
    poly(c, i ? '#73407a' : '#b1517e', [x - 143, 457, x - 14, v + 38, x + 18, v, x + 69, v + 24, x + 107, v + 25, x + 214, 457]);
  }
  for (let i = 19; i >= 0; i--) {
    const x = 922 + Math.sin(i * .53) * 15 + i * i * .96, y = 141 - i * 14, s = 23 + i * 5;
    oval(c, x, y, s * 1.15, s, down(c, y - s, y + s, '#342056', '#67255f', '#df5476'));
    oval(c, x - s * .84, y - 8, s * .77, s * .67, '#502057');
  }
  halo(c, 920, 162, 172, 155, '#ff4e37e0');
  poly(c, down(c, 160, 448, '#743064', '#39245d', '#1f204e'), [557, 458, 734, 329, 792, 307, 883, 164, 951, 164, 1016, 265, 1164, 369, 1301, 457], outline, 4);
  poly(c, '#9c4055', [883, 164, 811, 308, 738, 362, 792, 306]);
  poly(c, '#291b4d', [944, 173, 1027, 389, 1000, 366, 942, 313, 966, 320]);
  art(c, 'M879 163 L951 163 L981 218 L949 191 L961 241 L937 223 L944 282 L918 234 L902 245 L892 217 L851 245 L871 202 L839 227Z', '#f96942');
  art(c, 'M885 174 L863 234 L877 231 L832 297 L850 292 L750 375 M930 173 L914 192 L931 242 M948 175 L999 278 L1043 304', undefined, '#ff9344', 6);
  oval(c, 915, 164, 38, 7, '#ffed74', '#ff6238', 3);
  for (let i = 0; i < 9; i++) {
    const x = left + i * 400;
    oval(c, x, 451, 205, 51 + r() * 45, '#252651');
    for (let j = 0; j < 21; j++) oval(c, x - 184 + j * 18, 415 + r() * 28, 24, 12 + r() * 28, '#263462');
  }
  sea(c, r, 446, 575, true);
  const reflection = glitter(575, 449, true);
  return (ctx, t) => {
    reflection(ctx, t);
    for (let i = 0; i < 24; i++) {
      const f = (t * .29 + i * .271) % 1;
      ctx.globalAlpha = 1 - f;
      oval(ctx, 916 + Math.sin(i * 66) * f * 89 + f * f * 33, 160 - f * 166, 2, 3, '#ffc95a');
    }
  };
}

function lock(c: Ink, x: number, y: number, s: number): void {
  place(c, x, y, s);
  const hoop = 'M-25 5 V-26 C-25 -63 25 -63 25 -26 V6';
  art(c, hoop, undefined, '#301736', 19);
  art(c, hoop, undefined, '#ced1ec', 11);
  art(c, 'M-27 -16 V-26 Q-27 -52 1 -51', undefined, '#fff4dc', 3);
  box(c, -43, -5, 86, 69, down(c, -4, 64, '#fff07f', '#f89633', '#ad472f'), 10, '#321632', 5);
  line(c, '#fff8a3', 4, -34, 3, 30, 3);
  oval(c, 0, 23, 10, 10, '#411e39');
  poly(c, '#411e39', [0, 22, -8, 47, 8, 47]);
  c.restore();
}

function skull(c: Ink, x: number, y: number, size: number, color: Paint, edge: string): void {
  place(c, x, y, size);
  art(c, 'M-43 35 L-64 27 L-68 4 L-62 -6 C-96 -104 95 -104 62 -6 L68 4 L64 27 L43 35 L38 62 L-38 62Z', color, edge, 4);
  art(c, 'M-53 -24 L-9 -5 Q-14 22 -39 13 Q-55 6 -53 -24 M53 -24 L9 -5 Q14 22 39 13 Q55 6 53 -24 M0 8 L-10 28 L10 28Z', edge);
  for (const u of [-19, 0, 19]) line(c, edge, 6, u, 44, u, 62);
  c.restore();
}

function keep(c: Ink, x: number, y: number, scale: number, sign: number): void {
  place(c, x, y, scale * sign, 0, scale);
  poly(c, '#19193e', [-194, 10, -212, -50, -88, -98, 141, -80, 204, -18, 165, 10]);
  for (let i = 0; i < 3; i++) {
    const u = -143 + i * 103, v = i === 1 ? -231 : -313;
    box(c, u, v, 121, -v - 29, blend(c, u, 0, u + 121, 0, '#342754', '#61406b', '#352044'), 3, outline, 5);
    for (let j = v + 15; j < -34; j += 29) {
      line(c, '#22163c', 3, u, j, u + 119, j);
      const joint = u + 31 + ((j - v) % 2) * 49;
      line(c, '#22163c', 3, joint, j, joint, j + 26);
    }
    box(c, u - 9, v, 138, 30, '#77507a', 4, outline, 4);
    for (let j = 0; j < 4; j++) box(c, u - 8 + 36 * j, v - 23, 28, 32, '#73436a', 2, outline, 4);
    if (i !== 1) {
      for (const j of [35, 80]) box(c, u + j, v + 63, 13, 42, '#ff914b', 6, outline, 5);
      line(c, outline, 6, u + 58, v - 8, u + 58, v - 133);
      place(c, u + 60, v - 129, .72);
      art(c, 'M0 0 C54 19 92 -6 149 13 L125 36 L148 64 Q99 58 76 74 L0 65Z', '#21132f', outline, 4);
      line(c, '#e7b385', 6, 43, 16, 98, 57);
      line(c, '#e7b385', 6, 98, 16, 43, 57);
      skull(c, 70, 34, .33, '#ffe0b8', '#271432');
      c.restore();
    }
  }
  art(c, 'M-30 -30 V-146 C-30 -217 80 -217 80 -146 V-30Z', '#171031', '#986083', 12);
  for (let i = 0; i < 6; i++) line(c, '#613f60', 7, -17 + 17 * i, -157, -17 + 17 * i, -41);
  sag(c, -77, -159, 125, -159, 61, 9, '#a17b85');
  lock(c, 23, -111, .83);
  c.restore();
}

function fortress(c: Ink): void {
  keep(c, 262, 502, .94, 1);
  keep(c, 1247, 526, .79, -1);
  keep(c, -368, 511, 1.23, 1);
  keep(c, 1790, 487, .94, 1);
  for (const x of [-125, 1357]) {
    for (let i = 0; i < 7; i++) oval(c, x + Math.sin(i * 2) * 128, 584 + i * 20, 166, 112, '#141b40');
  }
}

function palm(c: Ink, x: number, y: number, side: number): void {
  place(c, x, y, side, 0, 1);
  art(c, 'M-187 602 Q-69 302 -18 -12 H13 Q-4 268 -96 602Z', blend(c, -143, 0, 0, 0, '#1a1230', '#5b2945', '#91404b'), outline, 7);
  for (let i = 0; i < 13; i++) {
    const v = 25 + 43 * i, u = -v * .15 - v * v * .00022;
    line(c, '#281530', 7, u - 18 - i * 2, v, u + 12 + i * 3, v + 10);
  }
  for (const angle of [-2.86, -2.3, -1.56, -.96, -.48, .04, .52, .95, 1.85, 2.54]) {
    place(c, 0, 0, 1, angle);
    art(c, 'M-5 0 Q111 -130 293 12 L217 -3 L192 -25 L197 -3 L149 -8 L116 -36 L127 -6 L66 -6 L53 -21 L55 -4Z', down(c, -66, 1, '#246671', '#133554', '#101734'), outline, 3);
    art(c, 'M2 -6 Q100 -70 270 2 Q99 -59 2 -6', '#459187');
    c.restore();
  }
  for (const u of [-16, 9, 31]) oval(c, u, 8 + u * .27, 17, 21, '#572b42', outline, 4);
  c.restore();
}

function chest(c: Ink, x: number, y: number, s: number, open: boolean): void {
  place(c, x, y, s);
  const brass = down(c, -128, 0, '#ffe075', '#e98431', '#ad4728');
  if (open) {
    box(c, -95, -157, 190, 90, '#853549', 16, outline, 6);
    box(c, -83, -144, 166, 75, '#45193b', 10, '#fec35e', 6);
    halo(c, 0, -85, 144, 113, '#ff9b29b5');
    for (let i = 0; i < 30; i++) oval(c, Math.sin(i * 37) * 75, -82 - Math.cos(i * 71) * 11 - i * .65, 12, 6, '#ffe256', '#ac542a', 2);
  } else art(c, 'M-94 -81 Q-97 -140 -47 -140 H47 Q97 -140 94 -81Z', '#a4423f', outline, 6);
  box(c, -95, -80, 190, 79, '#8b363e', 6, outline, 6);
  for (const v of [-56, -32]) line(c, '#502039', 4, -90, v, 90, v);
  for (const v of [-88, -16]) box(c, -97, v, 194, 14, brass, 4, '#502036', 3);
  for (const u of [-78, 59]) {
    box(c, u, open ? -86 : -130, 20, open ? 83 : 127, brass, 6, '#55223a', 3);
    for (const v of [-76, -37, -13]) oval(c, u + 10, v, 3, 3, '#6c3834');
  }
  lock(c, 0, -69, .56);
  c.restore();
}

function islandFront(c: Ink): void {
  for (const x of [-432, 140, 1307, 1924]) {
    palm(c, x, 48, x < 720 ? 1 : -1);
    for (let i = 0; i < 16; i++) {
      place(c, x, 684, 1, i * 2.4);
      art(c, 'M0 0 Q-98 -91 -38 -226 Q-8 -172 -7 -141 L-33 -125 L-3 -126 Q15 -71 0 0', down(c, -226, 0, '#196064', '#102342', '#10152e'), outline, 3);
      line(c, '#277571', 3, 0, -12, -32, -171);
      c.restore();
    }
  }
  chest(c, 126, 672, .96, true);
  chest(c, 1329, 666, .9, false);
  for (let i = 0; i < 39; i++) {
    const u = i % 2 ? 224 : 1222;
    oval(c, u + Math.sin(i * 2) * 61, 666 + Math.cos(i * 19) * 7 - i % 4 * 3, 10, 5, '#ffca51', '#88412b', 2);
  }
}

// Crypto Circus
function city(c: Ink, r: Random): Motion {
  box(c, left, topY, right - left, 1180, down(c, -180, 465, '#0d1031', '#262067', '#882ca3', '#fa5795'));
  stars(c, r, 249);
  halo(c, 720, 271, 503, 411, '#ff8cb454');
  for (let i = -3; i <= 3; i++) {
    poly(c, down(c, -311, 254, '#6ffaff00', '#64edff32'), [720 + i * 470, -311, 810 + i * 470, -311, 734, 276]);
  }
  skyline(c, r, 464, 350, ['#543282', '#512977', '#362b70'], true);
  skyline(c, r, 507, 267, ['#202153', '#372062', '#1a2158'], true);
  for (const x of [64, 422, 1022, 1405]) {
    const light = x > 720 ? pink : mint;
    box(c, x - 56, 85, 112, 430, '#202050', 8, outline, 5);
    box(c, x - 38, 54, 76, 57, '#262262', 6, outline, 5);
    poly(c, '#36316b', [x - 22, 58, x, -55, x + 22, 58], outline, 4);
    for (let i = 0; i < 21; i++) {
      box(c, x - 51, i * 19 + 102, 103, 7, i % 4 ? light + '5d' : light, 2);
    }
    line(c, light, 4, x - 43, 81, x - 21, 81, x, -51, x + 21, 81, x + 43, 81);
    halo(c, x, 75, 127, 211, light + '44');
  }
  const wx = 720, wy = 186;
  for (const s of [-1, 1]) line(c, '#211845', 19, wx, wy, wx + 128 * s, 513);
  for (let i = 0; i < 24; i++) {
    const a = tau * i / 24;
    line(c, '#ff80c68c', 3, wx, wy, wx + Math.cos(a) * 158, wy + Math.sin(a) * 158);
  }
  for (const size of [148, 159, 37]) oval(c, wx, wy, size, size, '#00000000', '#ff97c7', 4);
  halo(c, wx, wy, 163, 163, '#ff3fa478');
  for (let i = 0; i < 16; i++) {
    const a = i * tau / 16, x = wx + 163 * Math.cos(a), y = wy + 163 * Math.sin(a);
    box(c, x - 13, y - 6, 26, 20, '#532362', 5, outline, 3);
    box(c, x - 10, y - 4, 20, 9, gold, 3);
  }
  box(c, left, 509, right - left, 171, down(c, 509, 676, '#683777', '#262359', '#111835'));
  for (let i = 0; i < 255; i++) {
    const u = left + r() * 2880;
    box(c, u, 512 + r() * 163, r() * 132, 1 + r() * 3, [pink, mint, gold][i % 3] + '41', 2);
  }
  for (let x = -700; x < 2160; x += 162) line(c, '#101334', 3, 720, 509, x, 676);
  return (ctx, t) => {
    for (let i = 0; i < 72; i++) {
      const a = i * tau / 72;
      ctx.globalAlpha = .5 + .5 * Math.sin(t * 3 + a * 6);
      oval(ctx, wx + 154 * Math.cos(a), wy + 154 * Math.sin(a), 3, 3, '#fffde1');
    }
  };
}

function coin(c: Ink, x: number, y: number, size: number, angle: number): void {
  place(c, x, y, size * .84, angle, size);
  const metal = blend(c, -74, -77, 70, 79, '#fffca9', '#ffa428', '#ffdf62', '#e67227', '#ffeb87');
  halo(c, 0, 0, 158, 160, '#ffb52f85');
  oval(c, 10, 4, 82, 82, '#a3482c', '#4e1c42', 6);
  for (let i = 0; i < 17; i++) {
    const a = i * Math.PI / 16 - Math.PI / 2;
    line(c, '#ffc146', 3, 78 * Math.cos(a), 78 * Math.sin(a), 9 + 80 * Math.cos(a), 4 + 80 * Math.sin(a));
  }
  oval(c, 0, 0, 82, 82, metal, '#772f28', 4);
  oval(c, 0, 0, 65, 65, '#d96c27', '#ffe476', 4);
  oval(c, 0, 0, 57, 57, down(c, -58, 58, '#ab472b', '#f9b336'), '#943529', 3);
  poly(c, metal, [4, -51, 38, -7, 15, -7, 26, 7, -11, 53, 0, 16, -33, 16, -12, -15, -27, -15], '#933b26', 4);
  line(c, '#fff6a7', 4, 3, -40, -14, -20, -5, -20, -23, 11);
  spark(c, -54, -57, 16, '#fffcd9');
  c.restore();
}

function billboard(c: Ink, x: number, y: number, angle: number, a: string, b: string, light: string): void {
  place(c, x, y, 1, angle);
  for (const u of [-96, 96]) line(c, '#121331', 17, u, 62, u, 436);
  halo(c, 0, 0, 241, 191, light + '78');
  box(c, -154, -73, 308, 162, '#242049', 14, outline, 7);
  box(c, -155, -81, 310, 155, '#311848', 14, light, 6);
  box(c, -145, -71, 290, 135, down(c, -70, 64, '#40195f', '#1b1649'), 9, '#f6cffe', 2);
  for (let i = -4; i <= 4; i++) line(c, '#8c4ea33e', 1, i * 30, -70, i * 30, 62);
  line(c, light + '98', 6, -139, 48, -92, 16, -60, 44, -20, -18, 41, 7, 103, -39, 138, -47);
  lettering(c, a, 0, -27, 39, '#fff4ce', 270, '#31154c');
  lettering(c, b, 0, 25, 43, light, 267, '#29103d');
  for (let i = -6; i <= 6; i++) oval(c, i * 22, 81, 3, 3, gold);
  c.restore();
}

function bull(c: Ink, x: number, y: number): void {
  place(c, x, y);
  const metal = blend(c, -73, -112, 54, 61, '#fff4a3', '#ed8d32', '#ffdc5c', '#a54c30');
  box(c, -81, 98, 162, 120, '#43294e', 5, outline, 6);
  box(c, -98, 88, 196, 29, metal, 5, outline, 5);
  poly(c, metal, [-66, 85, -28, 26, 28, 26, 66, 85], outline, 4);
  for (const side of [-1, 1]) {
    place(c, 0, 0, side, 0, 1);
    art(c, 'M30 -52 Q98 -37 111 -121 Q143 -8 41 -8Z', metal, '#542337', 5);
    art(c, 'M39 -43 Q88 -38 106 -82 Q92 -30 36 -34Z', '#fff19a');
    poly(c, '#f6a237', [32, -17, 93, -25, 69, 4, 48, 10], '#612336', 4);
    c.restore();
  }
  poly(c, metal, [-58, -34, -32, -61, 31, -61, 58, -34, 42, 12, 23, 57, -23, 57, -42, 12], '#541d37', 5);
  poly(c, '#ffed83', [-33, -55, 26, -55, 0, 9]);
  poly(c, '#8a3626', [-45, -24, -12, -9, -18, 1, -36, -7]);
  poly(c, '#8a3626', [45, -24, 12, -9, 18, 1, 36, -7]);
  box(c, -36, 19, 72, 38, metal, 13, '#72312a', 4);
  for (const x of [-18, 18]) oval(c, x, 34, 6, 4, '#762c32');
  oval(c, 0, 55, 18, 18, '#00000000', '#ffdd60', 6);
  c.restore();
}

function strip(c: Ink): void {
  billboard(c, 214, 127, -.07, 'TO THE', 'MOON!', mint);
  billboard(c, 1225, 126, .082, 'BUY HIGH', 'SELL LOW', pink);
  billboard(c, -367, 198, .02, 'ULTRA', 'HODL', gold);
  billboard(c, 1809, 138, -.04, 'FOMO', '1000×', mint);
  for (const x of [-431, 213, 1229, 1840]) {
    halo(c, x, 340, 180, 190, '#fd791b54');
    bull(c, x, 366);
    for (let i = 0; i < 5; i++) box(c, x - 188 - i * 11, 518 + i * 22, 376 + i * 22, 24, '#261d47', 3, outline, 3);
    box(c, x - 190, 518, 380, 5, x < 720 ? mint : pink);
  }
  coin(c, 486, 128, .94, .23);
  coin(c, 965, 123, .84, -.32);
  coin(c, 720, 186, .55, .05);
}

function coupe(c: Ink, x: number, y: number, side: number, color: string, shine: string): void {
  place(c, x, y, side, 0, 1);
  oval(c, 0, 1, 211, 15, '#0a0a23b8');
  halo(c, 0, -4, 234, 32, shine + '85');
  art(c, 'M-186 -39 L-177 -86 L-106 -94 L-57 -135 Q-43 -143 33 -138 L111 -94 L174 -74 Q198 -67 203 -28 L179 -16 H-177Z', down(c, -138, -18, shine, color, '#33214d'), outline, 6);
  art(c, 'M-99 -94 L-51 -129 Q-32 -135 29 -130 L93 -94Z', down(c, -135, -93, '#606594', '#161637'), outline, 4);
  line(c, outline, 7, -16, -131, -30, -94);
  poly(c, '#bbc3ff63', [13, -129, 29, -128, 79, -98, 55, -98]);
  art(c, 'M-173 -78 Q-22 -93 177 -69 L114 -63 L18 -53 L-88 -66Z', shine + 'cd');
  art(c, 'M-50 -63 L76 -58 L41 -27 H-30Z', '#130f32');
  line(c, color, 4, -40, -56, 42, -40, 60, -51);
  line(c, '#0b1030', 6, -187, -31, -162, -20, 184, -20);
  box(c, -187, -74, 27, 12, '#ff526f', 4, outline, 3);
  poly(c, '#d6ffff', [142, -68, 186, -62, 192, -48, 167, -51], outline, 3);
  halo(c, 181, -56, 85, 41, '#8effffb8');
  poly(c, blend(c, 187, 0, 345, 0, '#9eefff4f', '#73ffff00'), [189, -60, 345, -68, 345, -8, 190, -49]);
  for (const u of [-117, 117]) {
    oval(c, u, -35, 41, 41, '#090c21', '#19172f', 4);
    oval(c, u, -35, 29, 29, '#1b1a36', shine, 3);
    for (let i = 0; i < 7; i++) line(c, '#70749f', 5, u, -35, u + 23 * Math.cos(i * tau / 7), -35 + 23 * Math.sin(i * tau / 7));
    oval(c, u, -35, 9, 9, '#262344', shine, 2);
  }
  c.restore();
}

function cars(c: Ink): void {
  coupe(c, 129, 663, 1, '#b12273', '#ff69c1');
  coupe(c, 1311, 662, -1, '#245dc3', '#53eaff');
  coupe(c, -394, 641, 1, '#a95123', gold);
  coupe(c, 1861, 647, -1, '#731260', '#ed58cf');
  for (const x of [10, 1418]) {
    line(c, outline, 15, x, -37, x, 504);
    line(c, '#784c9b', 4, x - 4, -37, x - 4, 504);
    coin(c, x, 283, .95, x < 700 ? -.28 : .28);
  }
}

// Dark Web Citadel
function lightning(c: Ink, r: Random): void {
  function fork(x: number, y: number, length: number, sign: number, width: number): void {
    const coords = [x, y];
    for (let j = 0; j < 12; j++) {
      x += (r() - .37) * length * .29 * sign;
      y += length * (.045 + r() * .074);
      coords.push(x, y);
      if (width > 2 && (j === 2 || j === 7)) fork(x, y, length * .45, -sign, 1.4);
    }
    line(c, '#923fff54', width * 6, ...coords);
    line(c, '#a673ff', width * 2.6, ...coords);
    line(c, '#eefbff', width, ...coords);
  }
  fork(172, 0, 494, 1, 4);
}

function storm(c: Ink, r: Random): Motion {
  box(c, left, topY, right - left, 1180, down(c, -217, 570, '#0c0c31', '#311858', '#7e36ad', '#4655b5', '#191640'));
  for (let i = 0; i < 50; i++) {
    const x = left + r() * 2880, y = 107 + r() * 315;
    cloud(c, x, y, 1 + r(), i % 2 ? '#241553a8' : '#482773bf', '#bf73e880');
  }
  for (let i = 0; i < 38; i++) {
    const x = left + i * 79, y = 34 + 76 * Math.sin(i * 1.23);
    oval(c, x, y - 110, 134, 147, down(c, y - 115, y + 39, '#100e31', '#25134e', '#6b328c'));
    oval(c, x - 68, y - 79, 86, 77, '#19133e');
  }
  for (const x of [478, 976]) halo(c, x, 175, 235, 367, '#b698ff60');
  const flash = bitmap(490, 527, ctx => {
    halo(ctx, 237, 231, 229, 231, '#d9b6ff8c');
    lightning(ctx, r);
  });
  return (ctx, t) => {
    for (const sign of [-1, 1]) {
      const f = (t + (sign === 1 ? 0 : 3.16)) % 7.4;
      const pulse = Math.max(0, 1 - Math.abs(f - .22) * 6, .68 - Math.abs(f - .53) * 7);
      place(ctx, 720 - 487 * sign, -91, sign, 0, 1);
      ctx.globalAlpha = .32 + .66 * pulse;
      ctx.drawImage(flash, 0, 0);
      ctx.restore();
    }
  };
}

function spire(c: Ink, x: number, y: number, s: number): void {
  place(c, x, y, s);
  poly(c, blend(c, -80, 0, 82, 0, '#141637', '#323467', '#161538', '#0b0d29'), [-108, 720, -76, 247, -55, 218, -49, 96, -26, 116, 0, 0, 26, 116, 49, 96, 55, 218, 76, 247, 108, 720], outline, 6);
  for (const side of [-1, 1]) {
    place(c, 0, 0, side, 0, 1);
    line(c, '#ab67df', 3, 1, 14, 27, 137, 45, 118, 49, 223, 72, 254, 88, 513);
    for (let v = 161; v < 423; v += 35) line(c, '#ac45c8', 4, 16, v + 12, 35, v);
    poly(c, '#23254d', [22, 348, 98, 260, 125, 167, 128, 380, 47, 488], outline, 4);
    line(c, '#7735a4', 5, 36, 366, 100, 298, 116, 240);
    c.restore();
  }
  halo(c, 0, 10, 42, 53, '#ff4ee581');
  oval(c, 0, 10, 4, 6, pink);
  c.restore();
}

function screen(c: Ink, x: number, y: number, angle: number, main: boolean, r: Random): void {
  place(c, x, y, 1, angle);
  const light = main ? '#65ffde' : '#dd5aff';
  halo(c, 0, 3, 269, 213, light + '4a');
  poly(c, '#2e2962', [-188, -76, -162, -110, 149, -110, 187, -74, 187, 81, 159, 108, -164, 108, -188, 82], outline, 7);
  box(c, -172, -95, 344, 189, '#0a102a', 16, outline, 4);
  box(c, -161, -85, 322, 169, down(c, -85, 85, '#15224b', '#101232', '#24214d'), 12, light, 3);
  for (const u of [-181, 181]) for (const v of [-65, 70]) bolt(c, u, v);
  for (let j = 0; j < 18; j++) {
    const v = -72 + j * 8;
    const n = main ? 5 : 7;
    for (let i = 0; i < n; i++) if (r() > .29) box(c, -148 + i * 11, v, 4 + r() * 7, 3, light + '75');
    if (j % 2) box(c, 102, v, r() * 44, 3, light + '77');
  }
  if (main) {
    halo(c, 0, 0, 124, 98, '#1bffc4ab');
    skull(c, 0, 2, 1.04, down(c, -58, 64, '#c9ffed', '#39ffcc', '#0ab8cc'), '#0c183b');
    for (const side of [-1, 1]) {
      halo(c, side * 33, -2, 26, 18, '#ff2758bc');
      oval(c, side * 33, -3, 6, 3, '#ff6896');
    }
  } else {
    place(c, 20, 0);
    for (let i = 0; i < 10; i++) {
      c.rotate(tau / 10);
      line(c, '#be66f1', 2, 0, 0, 0, -76);
      for (let j = 1; j < 5; j++) {
        const v = j * 16;
        art(c, `M0 ${-v} Q${v * .2} ${-v * .7} ${v * .588} ${-v * .809}`, undefined, '#8643b7', 2);
      }
    }
    art(c, 'M-63 0 Q0 -59 63 0 Q0 59 -63 0Z', '#ee69ef', '#351345', 4);
    oval(c, 0, 0, 22, 27, '#151132');
    oval(c, 0, 0, 5, 19, '#ff668e');
    c.restore();
  }
  for (let j = -78; j < 81; j += 5) box(c, -155, j, 310, 2, '#060a2f38');
  for (let i = -3; i <= 3; i++) box(c, 22 * i - 6, 97, 12, 4, i === 0 ? light : '#535893', 2);
  c.restore();
}

function citadel(c: Ink, r: Random): Motion {
  for (let x = left; x < right; x += 153) spire(c, x, 187 + r() * 155, .71 + r() * .49);
  for (const x of [-502, -44, 194, 1246, 1484, 1942]) spire(c, x, -91, 1.25);
  for (const sign of [-1, 1]) {
    spire(c, 720 + sign * 134, 47, 1);
    spire(c, 720 + sign * 205, 187, .91);
    for (let i = 0; i < 4; i++) sag(c, 720 + sign * 50, 54 + i * 19, 720 + sign * 577, -64 + i * 43, 154 + i * 9, 7, '#30214e');
  }
  spire(c, 720, -148, 1.35);
  poly(c, '#111533', [391, 676, 456, 453, 542, 394, 550, 288, 720, 172, 890, 288, 898, 394, 984, 453, 1049, 676], outline, 8);
  for (let i = 0; i < 5; i++) {
    const w = 165 - i * 18;
    line(c, i === 4 ? '#8f46c5' : '#353668', 10, 720 - w, 676, 720 - w, 381 + i * 16, 720, 250 + i * 24, 720 + w, 381 + i * 16, 720 + w, 676);
  }
  halo(c, 720, 514, 173, 220, '#752cbd8f');
  for (const x of [236, 1204]) screen(c, x, 159, x < 720 ? -.088 : .088, false, r);
  screen(c, 720, 125, 0, true, r);
  for (let i = 0; i < 6; i++) box(c, 493 - i * 32, 585 + i * 16, 454 + i * 64, 16, '#24204d', 3, outline, 3);
  return (ctx, t) => {
    for (const x of [236, 720, 1204]) {
      place(ctx, x, x === 720 ? 125 : 159, 1, x === 720 ? 0 : x < 720 ? -.088 : .088);
      const y = (t * 39 + x) % 150 - 75;
      box(ctx, -151, y, 302, 3, '#c2ffff30');
      box(ctx, -151, y - 9, 302, 9, '#a1faff0a');
      ctx.restore();
    }
  };
}

function fogMachines(c: Ink, r: Random): Motion {
  for (const sign of [1, -1]) {
    place(c, 720 - sign * 647, 0, sign, 0, 1);
    for (let i = 0; i < 4; i++) {
      const d = `M${-218 + i * 54} -490 C${-95 + i * 31} 228 ${33 - i * 16} 333 ${-58 + i * 29} 587`;
      art(c, d, undefined, outline, 20);
      art(c, d, undefined, i % 2 ? '#393569' : '#552a67', 8);
    }
    box(c, -119, 553, 222, 119, down(c, 553, 672, '#52467d', '#191836'), 13, outline, 7);
    box(c, -95, 567, 159, 81, '#111634', 7, '#8566a2', 3);
    for (let i = 0; i < 6; i++) box(c, -82, 577 + i * 11, 69, 6, '#424678', 2);
    box(c, 0, 588, 51, 21, '#2ccdbb', 2);
    for (let i = 0; i < 3; i++) oval(c, 9 + i * 16, 629, 5, 5, [pink, mint, gold][i]);
    box(c, 96, 578, 43, 61, '#555085', 7, outline, 5);
    oval(c, 139, 609, 13, 30, '#131331', mint, 3);
    halo(c, 140, 609, 77, 77, '#65fff87a');
    c.restore();
  }
  lettering(c, 'FOG', 98, 599, 16, outline, 43);
  lettering(c, 'FOG', 1342, 599, 16, outline, 43);
  const fog = bitmap(358, 137, ctx => {
    for (let i = 0; i < 17; i++) halo(ctx, 80 + r() * 198, 40 + r() * 59, 47 + r() * 35, 19 + r() * 21, '#85ccf53e');
  });
  return (ctx, t) => {
    for (const sign of [1, -1]) {
      for (let i = 0; i < 6; i++) {
        const f = (t * .091 + i / 6) % 1;
        const s = .35 + 1.4 * f;
        ctx.globalAlpha = .48 * Math.sin(f * Math.PI);
        ctx.drawImage(fog, 720 - sign * (503 - 612 * f) - 179 * s, 609 - f * 51 + Math.sin(i + t * .7) * 14 - 68 * s, 358 * s, 137 * s);
      }
    }
  };
}

// Floor materials. The bevel starts at the collision line, never above it.
function planks(c: Ink, r: Random, pier: boolean): void {
  const shades = pier ? ['#986078', '#714762', '#603959'] : ['#514275', '#403869', '#342e59'];
  for (let row = 0; row < 9; row++) {
    const y = floorY + row * 61;
    for (let x = left - (row % 2) * 176; x < right; x += 350) {
      const shade = shades[Math.floor(r() * 3)];
      box(c, x + 1, y + 2, 347, 58, down(c, y, y + 61, shade, pier ? '#452d50' : '#29224c'), 5, outline, 3);
      line(c, pier ? '#db927c' : '#8570a1', 3, x + 8, y + 5, x + 339, y + 5);
      for (let i = 0; i < 10; i++) {
        const u = x + 9 + r() * 217, v = y + 11 + r() * 42;
        art(c, `M${u} ${v} q31 ${r() * 9 - 4} ${43 + r() * 74} 0`, undefined, i % 4 ? '#100e2d48' : '#ffc7a327', 1 + r() * 2);
      }
      if (r() < .65) {
        const u = x + 61 + r() * 215;
        oval(c, u, y + 31, 18, 6, '#17113255', '#15113260', 2);
        oval(c, u, y + 31, 7, 2, '#0d0c2c99');
      }
      for (const u of [x + 14, x + 335]) bolt(c, u, y + 19, 3);
    }
  }
  if (pier) {
    for (const x of [-430, 72, 1320, 1820]) {
      for (let i = 0; i < 3; i++) sag(c, x - 185, 697 + i * 8, x + 93, 714 + i * 6, 76 - i * 6, 6, '#bc835c');
    }
  } else {
    for (const x of [-121, 1257]) {
      place(c, x, 726);
      art(c, 'M-209 41 C-37 -71 108 88 184 13 S77 14 194 56 Q277 90 413 38', undefined, '#0b102a', 10);
      art(c, 'M-209 39 C-37 -73 108 86 184 11 S77 12 194 54 Q277 88 413 36', undefined, '#373968', 3);
      c.restore();
    }
  }
}

function blocks(c: Ink, r: Random): void {
  for (let row = 0; row < 6; row++) for (let x = left - (row % 2) * 110; x < right; x += 220) {
    const y = floorY + row * 90;
    box(c, x + 1, y + 2, 217, 87, down(c, y, y + 90, '#965574', '#5c3a61', '#38244d'), 9, outline, 4);
    poly(c, '#d47b6b', [x + 4, y + 10, x + 13, y + 3, x + 207, y + 3, x + 196, y + 15, x + 57, y + 17]);
    line(c, '#462440', 3, x + 152, y + 8, x + 134, y + 29, x + 141, y + 37, x + 123, y + 61);
    for (let j = 0; j < 13; j++) oval(c, x + 12 + r() * 188, y + 23 + r() * 49, 2 + r() * 6, 2 + r() * 3, '#2617354d');
    if (row === 0) {
      poly(c, '#803547', [x + 92, y + 44, x + 109, y + 25, x + 128, y + 44, x + 109, y + 64], '#ee9950', 4);
      poly(c, gold, [x + 102, y + 44, x + 109, y + 35, x + 116, y + 44, x + 109, y + 53]);
    }
  }
  for (let x = left; x < right; x += 390) {
    sag(c, x, 743, x + 390, 743, 39, 5, '#1d514b');
    for (let j = 0; j < 9; j++) {
      const u = x + j * 41, v = 745 + Math.sin(j * .34) * 38;
      poly(c, '#24806f', [u, v, u + 22, v + 4, u + 26, v + 25, u + 5, v + 18], outline, 2);
    }
  }
}

function panels(c: Ink, r: Random, id: number, light: string): void {
  const tile = id === 4;
  for (let row = 0; row < 6; row++) for (let x = left - row % 2 * 131; x < right; x += 262) {
    const y = floorY + row * 91;
    box(c, x + 2, y + 2, 258, 88, down(c, y, y + 91, tile ? '#442561' : '#404475', '#1b1e42', '#10142d'), 7, outline, 4);
    line(c, '#7773aa', 3, x + 7, y + 80, x + 7, y + 11, x + 250, y + 11);
    if (tile) {
      poly(c, '#ffffff0e', [x + 12, y + 77, x + 94, y + 14, x + 167, y + 14, x + 87, y + 77]);
      for (let i = 0; i < 13; i++) box(c, x + 7 + r() * 143, y + 16 + r() * 59, r() * 102, 1 + r() * 2, i % 2 ? '#fc69ff33' : '#53eaff41', 2);
      line(c, x % 3 ? pink : mint, 3, x + 13, y + 81, x + 248, y + 81);
    } else {
      for (const u of [x + 18, x + 244]) for (const v of [y + 20, y + 72]) bolt(c, u, v);
      box(c, x + 34, y + 22, 193, 44, '#12132f', 6, '#414676', 3);
      for (let i = 0; i < 15; i++) {
        const u = x + 40 + i * 12;
        if (id === 2) box(c, u, y + 26, 7, 35, '#343964', 2);
        else poly(c, i % 5 ? '#323464' : '#8b3f8c', [u, y + 58, u + 10, y + 30, u + 18, y + 30, u + 8, y + 58]);
      }
      box(c, x + 62, y + 72, 133, 4, light, 2);
    }
  }
  if (id === 2) for (let i = 0; i < 3; i++) sag(c, -77, 688 + i * 20, 345, 727 + i * 10, 65, 9, ['#383a88', '#843c84', '#247892'][i]);
}

function orbit(c: Ink, r: Random): void {
  box(c, left, topY, right - left, floorY - topY + 2, down(c, -90, 680, '#080e35', '#292364', '#20689a'));
  halo(c, 620, 240, 830, 290, '#5660e282');
  stars(c, r, 660);
  place(c, 1050, 233, 1, -.25);
  halo(c, 0, 0, 265, 180, '#f2a4f277');
  oval(c, 0, 0, 228, 41, 'transparent', '#db9cff', 11);
  oval(c, 0, 0, 201, 33, 'transparent', '#ffdc90', 3);
  oval(c, 0, 0, 121, 121, down(c, -121, 121, '#ffdc9b', '#ee779b', '#8c54bc', '#382d79'), '#ffbaab', 3);
  c.beginPath();
  c.arc(0, 0, 120, 0, tau);
  c.clip();
  for (let i = -3; i <= 3; i++) {
    c.beginPath();
    c.ellipse(0, i * 30 - 25, 160, 38, 0, 0, Math.PI);
    finish(c, undefined, i % 2 ? '#ffddb445' : '#842f8e55', i % 2 ? 8 : 14);
  }
  c.restore();
  place(c, 1050, 233, 1, -.25);
  for (const radius of [201, 228]) {
    c.beginPath();
    c.ellipse(0, 0, radius, radius === 201 ? 33 : 41, 0, 0, Math.PI);
    finish(c, undefined, radius === 201 ? '#ffdc90' : '#db9cff', radius === 201 ? 3 : 11);
  }
  c.restore();
}

function relay(c: Ink): Motion {
  oval(c, 540, 1150, 1720, 696, down(c, 454, 685, '#bcffff', '#3392ba', '#244581', '#122452'), '#70eadc', 9);
  for (let i = 0; i < 4; i++) oval(c, 540, 1180 + 28 * i, 1730, 700, 'transparent', '#99ffed26', 14);
  return (ctx, t) => {
    place(ctx, 470 + 45 * Math.sin(.23 * t), 198 + 19 * Math.sin(.5 * t), .82, .23);
    line(ctx, '#99b0df', 7, -98, 0, 98, 0);
    for (const side of [-1, 1]) {
      for (let i = 0; i < 5; i++) {
        const x = side * (40 + i * 16);
        box(ctx, x - 7, -19, 14, 38, '#3959b1', 2, '#8ccdf5');
        line(ctx, '#729ce2', 2, x - 6, 0, x + 6, 0);
      }
    }
    box(ctx, -22, -27, 44, 58, '#ffc261', 8, outline, 4);
    oval(ctx, 0, -5, 13, 13, '#253165', mint, 3);
    line(ctx, '#fff', 3, 0, -27, 0, -46);
    oval(ctx, 0, -47, 5, 5, pink);
    ctx.restore();
  };
}

function airlock(c: Ink): void {
  for (let x = left; x < right; x += 145) {
    box(c, x, 615, 140, 68, '#12234a', 8, outline, 4);
    box(c, x + 10, 624, 120, 6, '#61ffca', 3);
    for (let i = 0; i < 7; i++) line(c, '#304e7c', 7, x + 13 + i * 17, 666, x + 24 + i * 17, 641);
  }
}

function floor(c: Ink, r: Random, id: number): void {
  const light = ['#938bff', '#ffbc84', mint, '#ffb24e', pink, '#cd68ff', '#61ffca'][id];
  c.save();
  c.beginPath();
  c.rect(left, floorY, right - left, bottom - floorY);
  c.clip();
  box(c, left, floorY, right - left, bottom - floorY, outline);
  if (id < 2) planks(c, r, id === 1);
  else if (id === 3) blocks(c, r);
  else panels(c, r, id, light);
  box(c, left, floorY, right - left, 11, '#100f28');
  box(c, left, floorY + 1, right - left, 6, down(c, floorY + 1, floorY + 7, '#fffae0', light));
  box(c, left, floorY + 8, right - left, 19, down(c, floorY + 8, floorY + 27, light + '63', light + '00'));
  box(c, left, floorY + 44, right - left, 480, down(c, floorY + 44, 920, '#070b2400', '#080c248c', '#06091ce0'));
  c.restore();
}

const worlds: [Illustrator, Illustrator, Illustrator][] = [
  [basementSky, den, denFront],
  [harbor, pierBoats, pierFront],
  [aisle, servers, machineFront],
  [islandSky, fortress, islandFront],
  [city, strip, cars],
  [storm, citadel, fogMachines],
  [orbit, relay, airlock],
];

interface Layer {
  image: Sheet;
  speed: number;
  motion: Motion | void;
}

// Retain just one stage, not every full-size backing store. Motion callbacks
// composite small sprites in the coordinate system of their own painted layer.
let cached: { id: number; layers: Layer[] } | undefined;

function illustrate(id: number): Layer[] {
  return worlds[id].map((draw, index) => {
    const r = dice(9371 + id * 319 + index * 83);
    const front = index === 2;
    let motion: Motion | void = undefined;
    const image = bitmap(right - left, (front ? bottom : floorY + 2) - topY, c => {
      c.translate(-left, -topY);
      if (front) {
        box(c, left, 160, right - left, 517, down(c, 160, 676, '#090e2900', '#0e153d58', '#0b113560', '#090d2b88'));
        halo(c, 720, 471, 828, 313, '#1016436b');
      }
      motion = draw(c, r);
      if (front) {
        halo(c, 720, 508, 762, 287, '#0a103438');
        floor(c, r, id);
      }
    });
    return { image, speed: [.055, .23, .55][index], motion };
  });
}

export function drawWorld(c: CanvasRenderingContext2D, world: number, t: number, offset: number, reduced: boolean): void {
  const id = Number.isInteger(world) && world >= 0 && world < worlds.length ? world : 0;
  if (cached?.id !== id) cached = { id, layers: illustrate(id) };
  const camera = reduced ? 0 : Math.max(-200, Math.min(200, offset));
  const time = reduced ? 0 : t;
  c.save();
  c.globalAlpha = 1;
  c.globalCompositeOperation = 'source-over';
  c.imageSmoothingEnabled = true;
  c.beginPath();
  c.rect(-600, topY, 2640, bottom - topY);
  c.clip();
  for (const layer of cached.layers) {
    c.save();
    c.translate(-camera * layer.speed, 0);
    c.drawImage(layer.image, left, topY);
    if (layer.motion) {
      c.beginPath();
      c.rect(left, topY, right - left, floorY - topY);
      c.clip();
      layer.motion(c, time);
    }
    c.restore();
  }
  c.restore();
}
