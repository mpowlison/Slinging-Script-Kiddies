export const worlds = [
  'The Basement of Doom',
  'Phishing Pier',
  'The Dodgy Data Center',
  'Ransom Island',
  'The Crypto Circus',
  'The Dark Web Citadel',
  'Orbital Help Desk',
]
export const floor = 676
export const anchor = { x: 240, y: 528 }
export const pad = { left: 362, right: 600 }
export const floorPads: Partial<Record<number, { name: string; color: string; boost: number; lift: number }>> = {
  2: { name: 'COOLING VENT', color: '#81f5ff', boost: 0, lift: 12 },
  4: { name: 'FAST TRACK', color: '#ffcb40', boost: 12, lift: 4 },
  6: { name: 'GRAVITY SLING', color: '#70ffcd', boost: 7, lift: 10 },
}
export type Material =
  | 'box'
  | 'glass'
  | 'wood'
  | 'rack'
  | 'metal'
  | 'shield'
  | 'coffee'
  | 'printer'
  | 'duck'
  | 'data'
  | 'enemy'
  | 'buoy'
  | 'lift'
  | 'swing'
  | 'hero'
  | 'vendor'
  | 'chair'
  | 'officeChair'
  | 'phone'
  | 'sprinkler'
  | 'shredder'
  | 'ac'
  | 'ups'
  | 'giant'
  | 'ground'
  | 'paper'
  | 'weight'
  | 'gable'
  | 'cell'
export type Piece = {
  x: number
  y: number
  w: number
  h: number
  mat: Material
  skin?: number
  boss?: boolean
  roof?: boolean
  links?: number[]
}
// Towers read bottom up. A two-letter bay has two posts and a lintel;
// its second letter is cargo. A single letter sits freely on the last floor.
const key: Record<string, Material> = {
  v: 'cell',
  h: 'gable',
  b: 'box',
  w: 'wood',
  g: 'glass',
  r: 'rack',
  m: 'metal',
  s: 'shield',
  c: 'coffee',
  p: 'printer',
  d: 'duck',
  a: 'data',
  e: 'enemy',
  B: 'enemy',
  u: 'buoy',
  l: 'lift',
  t: 'swing',
}
type Tower = [x: number, width: number, stack: string, base?: number]
type Plan = [title: string, shots: number, towers: Tower[]]
// Knock a suspended counterweight off its cable for a top-down attack.
const cranes: Record<number, [number, number]> = {
  4: [1015, 222],
  7: [807, 310],
  9: [1145, 202],
  12: [1167, 257],
  15: [965, 232],
  17: [760, 281],
  19: [1025, 242],
  21: [966, 211],
  23: [782, 252],
  26: [1072, 260],
  28: [1006, 225],
  30: [868, 205],
  33: [851, 241],
  35: [1186, 227],
}
const plans: Plan[] = [
  [
    'Have You Tried Rebooting?',
    3,
    [
      [955, 200, 'bc e'],
      [1180, 158, 'a'],
    ],
  ],
  [
    'Password123',
    3,
    [
      [786, 146, 'b d'],
      [980, 200, 'ge a'],
      [1200, 192, 'bc e'],
    ],
  ],
  [
    'This Meeting Could Have Been an Email',
    3,
    [
      [835, 178, 'we b'],
      [1025, 195, 'c'],
      [1230, 194, 'ba ge e'],
    ],
  ],
  [
    'The Great Caffeine Incident',
    4,
    [
      [770, 168, 'g c'],
      [980, 214, 'bc we e'],
      [1245, 180, 'be d'],
    ],
  ],
  [
    'Mom, I’m Streaming!',
    4,
    [
      [740, 155, 'be h'],
      [944, 212, 'wc ba B'],
      [1190, 185, 'gc e'],
    ],
  ],
  [
    'Definitely Not a Scam',
    3,
    [
      [640, 70, 'u'],
      [926, 180, 'wc e'],
      [1205, 205, 'we d'],
    ],
  ],
  [
    'Someone Clicked It',
    4,
    [
      [718, 180, 'ba we h'],
      [944, 150, 'u'],
      [1174, 237, 'gc wc e'],
    ],
  ],
  [
    'Reply All Hands',
    4,
    [
      [803, 165, 'we e'],
      [1000, 160, 'c'],
      [1210, 198, 'wd bc e'],
    ],
  ],
  [
    'Gone Spear Fishing',
    4,
    [
      [660, 100, 'u'],
      [868, 190, 'we d'],
      [1090, 205, 'wc ge a'],
      [1305, 130, 'e'],
    ],
  ],
  [
    'Hook, Line & Sinker',
    4,
    [
      [744, 186, 'ge a'],
      [980, 195, 'u'],
      [1222, 210, 'we gc B'],
    ],
  ],
  [
    'The Printer Is Offline',
    3,
    [
      [730, 132, 'p'],
      [955, 186, 'ge r'],
      [1200, 195, 'rp e'],
    ],
  ],
  [
    'Unplanned Maintenance',
    4,
    [
      [668, 126, 'l', 206],
      [903, 202, 'ra ge h'],
      [1120, 150, 'p'],
      [1290, 135, 'be'],
    ],
  ],
  [
    'That’s Not How Wi-Fi Works',
    4,
    [
      [720, 180, 'gp e'],
      [934, 145, 'l', 135],
      [1130, 170, 're e'],
      [1300, 125, 'd'],
    ],
  ],
  [
    'Cable Mismanagement',
    4,
    [
      [690, 135, 'r'],
      [892, 225, 'wp ge e'],
      [1092, 125, 'l', 230],
      [1270, 150, 're a'],
    ],
  ],
  [
    'Toaster Uprising',
    5,
    [
      [685, 140, 'l', 175],
      [888, 195, 'rp e'],
      [1132, 218, 'gg rc B'],
      [1310, 120, 'e'],
    ],
  ],
  [
    'Piracy Is Not a Backup',
    4,
    [
      [640, 150, 't', 240],
      [879, 188, 'we wc h'],
      [1086, 155, 'a'],
      [1260, 165, 'me h'],
    ],
  ],
  [
    'X Marks the Ticket',
    4,
    [
      [740, 195, 'mc e'],
      [999, 132, 't', 170],
      [1240, 195, 'wd we e'],
    ],
  ],
  [
    'Patch Me If You Can',
    4,
    [
      [673, 137, 'e'],
      [868, 204, 'wc ma e'],
      [1092, 110, 't', 300],
      [1266, 162, 'gp e'],
    ],
  ],
  [
    'Plank Maintenance',
    5,
    [
      [690, 158, 'gb e'],
      [877, 98, 't', 140],
      [1082, 200, 're we c'],
      [1284, 145, 'ma e'],
    ],
  ],
  [
    'A Very Hostile Takeover',
    5,
    [
      [710, 180, 'mc d'],
      [901, 106, 't', 255],
      [1107, 201, 'we mp B'],
      [1302, 141, 'e'],
    ],
  ],
  [
    'To the Moon!',
    4,
    [
      [710, 182, 'rp'],
      [925, 205, 'gc ge e'],
      [1160, 188, 'wa me'],
    ],
  ],
  [
    'Buy High, Cry Low',
    4,
    [
      [700, 155, 'ge'],
      [902, 192, 'ba gc we e'],
      [1093, 140, 'p'],
      [1265, 177, 'me'],
    ],
  ],
  [
    'Non-Fungible Trouble',
    5,
    [
      [708, 178, 'md ge'],
      [953, 241, 'we gp e'],
      [1210, 190, 'rp h a'],
    ],
  ],
  [
    'Friday at 4:59 PM',
    5,
    [
      [685, 145, 're a'],
      [870, 170, 'wc e'],
      [1060, 175, 'mp g'],
      [1260, 167, 'ge be e'],
    ],
  ],
  [
    'The Golden Parachute',
    5,
    [
      [742, 173, 'gp me'],
      [965, 208, 'rc wa B'],
      [1217, 195, 'we ge d'],
    ],
  ],
  [
    'The Audit Strikes Back',
    4,
    [
      [674, 150, 's'],
      [871, 191, 'we p'],
      [1111, 198, 'sc e'],
      [1308, 120, 'a'],
    ],
  ],
  [
    'Zero Trust Issues',
    5,
    [
      [702, 153, 'se h'],
      [912, 211, 'rp ga e'],
      [1135, 153, 'l', 233],
      [1300, 141, 'me'],
    ],
  ],
  [
    'The Motherboard',
    5,
    [
      [660, 135, 't', 252],
      [864, 180, 'sc we e'],
      [1068, 175, 'mp e'],
      [1260, 166, 're a'],
    ],
  ],
  [
    'Out of Office Forever',
    5,
    [
      [702, 165, 'me g'],
      [918, 186, 'sa gc e'],
      [1098, 105, 's'],
      [1270, 168, 'wc re e'],
    ],
  ],
  [
    'The Final Escalation',
    6,
    [
      [660, 142, 'se'],
      [848, 177, 'mc ge'],
      [1058, 205, 'sp rc B'],
      [1277, 169, 'me we h'],
    ],
  ],
  ['Please Hold for Orbit', 4, [[740, 158, 'gv e'], [925, 142, 'v'], [1110, 193, 'we a']]],
  ['Satellite Office', 4, [[718, 162, 'be d'], [917, 184, 'wv ge'], [1175, 198, 'gp e']]],
  ['Payload Too Large', 5, [[676, 112, 'u'], [851, 193, 'rv ge e'], [1060, 151, 'v'], [1250, 175, 'me a']]],
  ['Spacebar Jam', 5, [[690, 158, 'ge v'], [873, 171, 'mv e'], [1050, 120, 'l', 217], [1250, 202, 'wv rd e']]],
  ['Mission Out of Control', 6, [[678, 150, 'ge v'], [877, 192, 'mv we'], [1081, 200, 'rv ga B'], [1287, 170, 'wc e']]],
]

// Return fresh pieces so editor changes never mutate the campaign templates.
export function level(i: number) {
  const [title, shots, towers] = plans[i]
  const world = Math.floor(i / 5),
    pieces: Piece[] = []
  for (const [x, width, stack, base = 0] of towers) {
    let y = floor - base
    for (const slot of stack.split(' ')) {
      const framed = slot.length === 2,
        mat = key[slot.at(-1)!],
        boss = slot === 'B'
      const add = (mat: Material, x: number, w: number, h: number, top = y, roof = false) =>
        pieces.push({
          mat,
          x,
          y: top - h / 2,
          w,
          h,
          roof,
          boss,
          skin: mat === 'enemy' ? 7 + (world % 6) : undefined,
        })
      const size = boss ? 91 : 61
      if (mat === 'enemy') add(mat, x, size, size)
      else if (mat === 'lift' || mat === 'swing') add(mat, x, width, 24)
      else if (mat === 'gable') add(mat, x, width, 64)
      else if (mat === 'buoy') add(mat, x, 68, 68)
      else if (mat === 'duck') add(mat, x, 43, 43)
      else if (mat === 'shield') add(mat, x, 22, 171)
      else if (mat === 'rack') add(mat, x, 61, 92)
      else if (mat === 'coffee') add(mat, x, 58, 78)
      else if (mat === 'printer') add(mat, x, 81, 62)
      else add(mat, x, framed ? 62 : Math.min(width * 0.72, 98), 59)
      if (!framed) {
        y -= pieces.at(-1)!.h
        continue
      }
      const post = key[slot[0]],
        h = 100 + (i % 3) * 6,
        w = post === 'rack' ? 36 : post === 'shield' ? 18 : 26
      for (const side of [-1, 1]) add(post, x + side * (width / 2 - w / 2 - 6), w, h)
      y -= h
      add(post === 'rack' || post === 'coffee' ? 'wood' : post, x, width, 23, y, true)
      y -= 23
    }
  }
  const crane = cranes[i + 1]
  if (crane) pieces.push({ mat: 'weight', x: crane[0], y: crane[1], w: 82, h: 82 })
  return {
    title,
    shots,
    pieces,
    world,
    boss: i % 5 === 4,
    objective: pieces.some((p) => p.mat === 'data')
      ? 'Rescue the data'
      : pieces.some((p) => p.mat === 'duck')
        ? 'Find the duck'
        : 'Save a defender',
  }
}
export type Level = ReturnType<typeof level>
export const levels = plans.map((_, i) => level(i))
