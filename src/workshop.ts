import './workshop.css'
import { floor, worlds, type levels, type Material } from './levels'
import type { Simulation } from './physics'
import { heroes } from './roster'
import { drawDevice } from './props'

export type CustomLevel = (typeof levels)[number]

// Store grid cells, never arbitrary physics bodies or user-supplied actor IDs.
const palette = {
  enemy: ['Hacker', 2, 2],
  box: ['Box', 2, 2],
  wood: ['Wood', 1, 3],
  glass: ['Glass', 1, 3],
  metal: ['Metal', 4, 1],
  rack: ['Rack', 2, 3],
  shield: ['Shield', 1, 4],
  data: ['Data', 2, 2],
  duck: ['Duck', 1, 1],
  coffee: ['Coffee', 2, 2],
  printer: ['Printer', 2, 2],
  buoy: ['Bumper', 2, 2],
  officeChair: ['Office chair', 2, 2],
  phone: ['Conference phone', 2, 1],
  sprinkler: ['Sprinkler', 2, 1],
  shredder: ['Shredder', 2, 2],
  ac: ['AC', 2, 1],
  ups: ['UPS', 2, 2],
} satisfies Partial<Record<Material, [string, number, number]>>
type Kind = keyof typeof palette
const hints: Partial<Record<Kind, string>> = {
  officeChair: 'Hit the chair to roll it through a stack.',
  phone: 'Break the phone to send a shockwave through nearby props.',
  sprinkler: 'Mount above a surface to make it slippery.',
  shredder: 'Drop objects into the blades from above.',
  ac: 'Place under the flight path to blow projectiles upward.',
  ups: 'Break the power cell to start a 0.9 second fuse.',
}
type Tile = { kind: Kind; col: number; row: number; turned: boolean; links?: number[] }
type Stage = { title: string; shots: number; world: number; tiles: Tile[] }
type Campaign = { version: 1; name: string; stages: Stage[] }
const cols = 24,
  rows = 15,
  cell = 40,
  maxTiles = 64,
  maxStages = 20,
  maxPacks = 12
const storage = 'ssk.workshop.v1'
const kinds = Object.keys(palette) as Kind[]
const size = (t: Tile) => {
  const [, w, h] = palette[t.kind]
  return t.turned ? [h, w] : [w, h]
}
function fits(tiles: Tile[], t: Tile, skip = -1) {
  const [w, h] = size(t)
  return (
    t.col >= 0 &&
    t.row >= 0 &&
    t.col + w <= cols &&
    t.row + h <= rows &&
    !tiles.some((p, i) => {
      const [a, b] = size(p)
      return i !== skip && t.col < p.col + a && t.col + w > p.col && t.row < p.row + b && t.row + h > p.row
    })
  )
}
function build(s: Stage): CustomLevel {
  const has = (kind: Kind) => s.tiles.some((t) => t.kind === kind)
  return {
    title: s.title.trim(),
    world: s.world,
    shots: s.shots,
    boss: false,
    objective: has('data') ? 'Rescue the data' : has('duck') ? 'Find the duck' : 'Save a defender',
    pieces: s.tiles.map((t) => {
      const [w, h] = size(t)
      return {
        mat: t.kind,
        w: w * cell,
        h: h * cell,
        links: t.links,
        x: 440 + (t.col + w / 2) * cell,
        y: floor - (rows - t.row - h / 2) * cell,
        skin: t.kind === 'enemy' ? 7 + s.world : undefined,
      }
    }),
  }
}
function starter(): Stage {
  return {
    title: 'Crash course',
    shots: 4,
    world: 0,
    tiles: [
      { kind: 'wood', col: 10, row: 12, turned: false },
      { kind: 'wood', col: 13, row: 12, turned: false },
      { kind: 'metal', col: 10, row: 11, turned: false },
      { kind: 'enemy', col: 11, row: 9, turned: false },
      { kind: 'data', col: 11, row: 13, turned: false },
      { kind: 'box', col: 17, row: 13, turned: false },
      { kind: 'enemy', col: 17, row: 11, turned: false },
    ],
  }
}
function check(ok: unknown, message = 'Invalid campaign format or unsupported version.'): asserts ok {
  if (!ok) throw new Error(message)
}
function record(value: unknown): asserts value is Record<string, unknown> {
  check(value && typeof value === 'object' && !Array.isArray(value))
}
function integer(n: unknown, min: number, max: number): number {
  check(typeof n === 'number' && Number.isInteger(n) && n >= min && n <= max)
  return n
}
// Titles also reach the game's existing HTML-based pause screen.
function title(value: unknown): string {
  check(
    typeof value === 'string' && value.length <= 40 && !/[<>&\p{C}]/u.test(value),
    'Use up to 40 characters without markup or control characters.',
  )
  return value
}
function decode(value: unknown): Campaign {
  record(value)
  check(
    value.version === 1 &&
      Array.isArray(value.stages) &&
      value.stages.length &&
      value.stages.length <= maxStages,
  )
  const stages = value.stages.map((s: unknown) => {
    record(s)
    check(Array.isArray(s.tiles) && s.tiles.length <= maxTiles)
    const tiles: Tile[] = []
    for (const item of s.tiles) {
      record(item)
      const kind = kinds.find((k) => k === item.kind)
      check(kind && typeof item.turned === 'boolean')
      const t = {
        kind,
        turned: item.turned,
        col: integer(item.col, 0, cols - 1),
        row: integer(item.row, 0, rows - 1),
      }
      check(fits(tiles, t), 'Overlapping or out-of-bounds pieces.')
      if (item.links !== undefined) {
        check(Array.isArray(item.links) && item.links.length <= 3)
        const last = s.tiles.length - 1
        const links = item.links.map((j) => integer(j, tiles.length + 1, last))
        check(new Set(links).size === links.length)
        tiles.push({ ...t, links })
      } else tiles.push(t)
    }
    return {
      title: title(s.title),
      world: integer(s.world, 0, worlds.length - 1),
      shots: integer(s.shots, 1, 10),
      tiles,
    }
  })
  return { version: 1, name: title(value.name), stages }
}
function ready(pack: Campaign) {
  check(pack.name.trim(), 'Name your campaign first.')
  pack.stages.forEach((s, i) => {
    check(s.title.trim(), `Name level ${i + 1} first.`)
    check(
      s.tiles.some((t) => t.kind === 'enemy'),
      `Add a hacker to level ${i + 1}.`,
    )
  })
}
function el<K extends keyof HTMLElementTagNameMap>(tag: K, text = '', cls = '') {
  const node = document.createElement(tag)
  node.className = cls
  node.textContent = text
  return node
}
function button(text: string, action: () => void, disabled = false) {
  const b = el('button', text)
  b.type = 'button'
  b.disabled = disabled
  b.onclick = action
  return b
}
function select(label: string, names: string[], index: number, change: (i: number) => void) {
  const input = el('select')
  input.setAttribute('aria-label', label)
  names.forEach((name) => input.add(new Option(name)))
  input.selectedIndex = index
  input.onchange = () => {
    if (input.selectedIndex >= 0) change(input.selectedIndex)
  }
  return input
}
function isolateKeys(node: HTMLElement) {
  node.onkeydown = (e) => {
    if (e.key !== 'Escape') e.stopPropagation()
  }
}
let library: Campaign[] = []
let current = 0,
  stage = 0
export function workshop(root: HTMLElement, play: (levels: CustomLevel[], sandbox: boolean) => void): void {
  const panel = el('section', '', 'ws'),
    status = el('span', '', 'ws-status')
  isolateKeys(panel)
  status.setAttribute('role', 'status')
  root.replaceChildren(panel)
  if (!library.length) {
    try {
      const raw = localStorage.getItem(storage)
      if (raw) {
        const data: unknown = JSON.parse(raw)
        check(Array.isArray(data) && data.length <= maxPacks)
        library = data.map(decode)
      }
    } catch {
      status.textContent = 'Could not load local campaigns.'
    }
    if (!library.length) library.push({ version: 1, name: 'Training grounds', stages: [starter()] })
  }
  function save() {
    try {
      localStorage.setItem(storage, JSON.stringify(library))
      status.textContent = 'Saved on this device'
    } catch {
      status.textContent = 'Session only — export a copy before leaving.'
    }
  }
  function report(error: unknown) {
    status.textContent =
      error instanceof Error && !(error instanceof SyntaxError) ? error.message : 'Invalid JSON file.'
  }
  function open(i: number, j = 0) {
    current = i
    stage = j
    undo.length = 0
    save()
    render()
  }
  const undo: Tile[][] = []
  let kind: Kind = 'enemy',
    turned = false,
    erase = false
  function render() {
    const pack = library[current],
      stages = pack.stages,
      s = stages[stage]
    const header = el('div', '', 'ws-row'),
      files = el('div', '', 'ws-row'),
      settings = el('div', '', 'ws-row')
    const back = el('button', '← Back')
    back.dataset.go = 'back'
    const run = (all: boolean, sandbox: boolean) => {
      const chosen = all ? stages : [s]
      try {
        if (!sandbox) ready({ ...pack, stages: chosen })
      } catch (err) {
        report(err)
        return
      }
      play(chosen.map(build), sandbox)
    }
    header.append(
      back,
      el('h2', 'Workshop'),
      status,
      button('Sandbox ∞', () => run(false, true)),
      button('Test level', () => run(false, false)),
      button('Play campaign', () => run(true, false)),
    )
    function nameField(label: string, value: string, update: (name: string) => void) {
      const field = el('input')
      field.placeholder = label
      field.setAttribute('aria-label', label)
      field.maxLength = 40
      field.value = value
      field.oninput = () => {
        try {
          value = title(field.value)
        } catch (err) {
          field.value = value
          report(err)
          return
        }
        update(value)
        save()
      }
      return field
    }
    const packs = select(
      'Campaign',
      library.map((p, i) => `${i + 1}. ${p.name}`),
      current,
      (i) => open(i),
    )
    const file = el('input')
    file.type = 'file'
    file.accept = '.json,application/json'
    file.hidden = true
    file.onchange = async () => {
      const source = file.files?.[0]
      if (!source) return
      file.value = ''
      try {
        check(source.size <= 256 * 1024, 'Choose a JSON file up to 256 KiB.')
        const incoming = decode(JSON.parse(await source.text()))
        ready(incoming)
        if (!panel.contains(file) || !root.contains(panel)) return
        check(library.length < maxPacks, 'Campaign library full.')
        library.push(incoming)
        open(library.length - 1)
      } catch (err) {
        report(err)
      }
    }
    const full = library.length >= maxPacks
    files.append(
      el('strong', 'Campaign'),
      packs,
      nameField('Campaign name', pack.name, (name) => {
        pack.name = name
        packs.options[current].text = `${current + 1}. ${name}`
      }),
      button(
        'New campaign',
        () => {
          library.push({ version: 1, name: `Campaign ${library.length + 1}`, stages: [starter()] })
          open(library.length - 1)
        },
        full,
      ),
      file,
      button('Import JSON', () => file.click(), full),
      button('Export JSON', () => {
        try {
          ready(pack)
        } catch (err) {
          report(err)
          return
        }
        const link = el('a')
        link.href = URL.createObjectURL(new Blob([JSON.stringify(pack)], { type: 'application/json' }))
        link.download = (pack.name.replace(/[^\w-]+/g, '-') || 'campaign') + '.json'
        link.click()
        setTimeout(() => URL.revokeObjectURL(link.href), 30000)
      }),
      button(
        'Delete campaign',
        () => {
          if (!confirm(`Delete “${pack.name}” and all its levels?`)) return
          library.splice(current, 1)
          open(0)
        },
        library.length === 1,
      ),
    )
    const list = select(
      'Level',
      stages.map((l, i) => `${i + 1}. ${l.title}`),
      stage,
      (i) => open(current, i),
    )
    const move = (to: number) => {
      stages.splice(stage, 1)
      stages.splice(to, 0, s)
      open(current, to)
    }
    const add = (copy: boolean) => {
      stages.splice(
        stage + 1,
        0,
        copy ? structuredClone(s) : { ...s, title: `Level ${stages.length + 1}`, tiles: [] },
      )
      open(current, stage + 1)
    }
    settings.append(
      el('strong', 'Level'),
      list,
      nameField('Level title', s.title, (name) => {
        s.title = name
        list.options[stage].text = `${stage + 1}. ${name}`
      }),
      select('World', worlds, s.world, (i) => {
        s.world = i
        save()
      }),
      select(
        'Shots',
        Array.from({ length: 10 }, (_, i) => `${i + 1} shots`),
        s.shots - 1,
        (i) => {
          s.shots = i + 1
          save()
        },
      ),
      button('Earlier', () => move(stage - 1), !stage),
      button('Later', () => move(stage + 1), stage === stages.length - 1),
      button('+ Level', () => add(false), stages.length >= maxStages),
      button('Duplicate', () => add(true), stages.length >= maxStages),
      button(
        'Delete level',
        () => {
          if (!confirm(`Delete “${s.title}”?`)) return
          stages.splice(stage, 1)
          open(current, Math.min(stage, stages.length - 1))
        },
        stages.length === 1,
      ),
    )
    const tools = el('div', '', 'ws-row'),
      board = el('div', '', 'ws-board'),
      count = el('span')
    let wiring = false,
      start = -1
    const help = el('p')
    const history = button('Undo', () => {
      start = -1
      s.tiles = undo.pop()!
      save()
      draw()
    })
    function icon(k: Kind) {
      const canvas = el('canvas')
      canvas.width = palette[k][1] * cell
      canvas.height = palette[k][2] * cell
      const c = canvas.getContext('2d')!
      c.translate(canvas.width / 2, canvas.height / 2)
      drawDevice(c, k, 0)
      return canvas
    }
    function commit(next: Tile[]) {
      start = -1
      undo.push(s.tiles)
      if (undo.length > 50) undo.shift()
      s.tiles = next
      save()
      draw()
    }
    function draw() {
      board.replaceChildren()
      help.textContent = erase
        ? 'Tap a piece to erase it and its cables.'
        : wiring
          ? start < 0
            ? 'Choose the first cable endpoint. Repeat a connection to remove it.'
            : 'Choose another piece to link or unlink it.'
          : (hints[kind] ??
            'Launch from left → Tap empty space to place. Drag pieces to move. Stack on the bright floor; loose pieces fall.')
      const center = (t: Tile) => {
        const [w, h] = size(t)
        return [t.col + w / 2, t.row + h / 2]
      }
      for (const t of s.tiles) {
        for (const j of t.links ?? []) {
          const [x, y] = center(t),
            [u, v] = center(s.tiles[j])
          const line = el('span', '', 'ws-cable')
          Object.assign(line.style, {
            left: `${(100 * x) / cols}%`,
            top: `${(100 * y) / rows}%`,
            width: `${(100 * Math.hypot(u - x, v - y)) / cols}%`,
            transform: `rotate(${Math.atan2(v - y, u - x)}rad)`,
          })
          board.append(line)
        }
      }
      s.tiles.forEach((t, i) => {
        const tile = el('span', palette[t.kind][0], 'ws-tile')
        if (hints[t.kind]) {
          tile.replaceChildren(icon(t.kind))
          tile.title = palette[t.kind][0]
        }
        tile.classList.toggle('ws-endpoint', start === i)
        tile.dataset.index = String(i)
        tile.dataset.kind = t.kind
        position(tile, t)
        board.append(tile)
      })
      count.textContent = `${s.tiles.length}/${maxTiles} pieces`
      history.disabled = !undo.length
    }
    function position(node: HTMLElement, t: Tile) {
      const [w, h] = size(t)
      Object.assign(node.style, {
        left: `${(100 * t.col) / cols}%`,
        top: `${(100 * t.row) / rows}%`,
        width: `${(100 * w) / cols}%`,
        height: `${(100 * h) / rows}%`,
        writingMode: w < h ? 'vertical-rl' : 'horizontal-tb',
      })
    }
    function paletteBar() {
      tools.replaceChildren()
      for (const k of kinds) {
        const b = button(palette[k][0], () => {
          kind = k
          turned = erase = wiring = false
          paletteBar()
        })
        if (hints[k]) {
          b.prepend(icon(k))
          b.title = hints[k]
        }
        b.setAttribute('aria-pressed', String(!wiring && !erase && kind === k))
        tools.append(b)
      }
      const [, w, h] = palette[kind]
      const cable = button('Network cable', () => {
        wiring = !wiring
        erase = false
        paletteBar()
      })
      cable.setAttribute('aria-pressed', String(wiring))
      const rubber = button('Erase', () => {
        erase = !erase
        wiring = false
        paletteBar()
      })
      rubber.setAttribute('aria-pressed', String(erase))
      tools.append(
        cable,
        button(
          `Rotate ${turned ? h : w}×${turned ? w : h}`,
          () => {
            turned = !turned
            paletteBar()
          },
          wiring || erase || w === h,
        ),
        rubber,
        history,
        button('Clear', () => {
          if (s.tiles.length) commit([])
        }),
        count,
      )
      start = -1
      draw()
    }
    board.onpointerdown = (e) => {
      if (e.button || !e.isPrimary) return
      const i = Number((e.target as HTMLElement).dataset.index ?? -1)
      if (wiring) {
        if (start < 0 || i < 0 || i === start) {
          start = i === start ? -1 : i
          draw()
          return
        }
        // Store each undirected edge once, on the lower-indexed tile.
        const a = Math.min(start, i),
          b = Math.max(start, i)
        const next = s.tiles.slice(),
          links = next[a].links ?? []
        if (!links.includes(b) && links.length >= 3) {
          status.textContent = 'Cable limit reached for this piece.'
          return
        }
        next[a] = { ...next[a], links: links.includes(b) ? links.filter((j) => j !== b) : [...links, b] }
        commit(next)
        return
      }
      if (erase) {
        if (i >= 0)
          commit(
            s.tiles
              .filter((_, j) => i !== j)
              .map((t) => ({ ...t, links: t.links?.filter((j) => j !== i).map((j) => (j > i ? j - 1 : j)) })),
          )
        return
      }
      if (i < 0 && s.tiles.length >= maxTiles) {
        status.textContent = 'Piece limit reached.'
        return
      }
      const t = { ...(s.tiles[i] ?? { kind, turned, col: 0, row: 0 }) }
      const rect = board.getBoundingClientRect(),
        [w, h] = size(t)
      const x = (p: PointerEvent) => ((p.clientX - rect.left) * cols) / rect.width
      const y = (p: PointerEvent) => ((p.clientY - rect.top) * rows) / rect.height
      const dx = i < 0 ? w / 2 : x(e) - t.col,
        dy = i < 0 ? h / 2 : y(e) - t.row
      const ghost = el('span', palette[t.kind][0], 'ws-tile ws-ghost')
      if (hints[t.kind]) ghost.replaceChildren(icon(t.kind))
      board.append(ghost)
      board.setPointerCapture(e.pointerId)
      function preview(p: PointerEvent) {
        t.col = Math.max(0, Math.min(cols - w, Math.round(x(p) - dx)))
        t.row = Math.max(0, Math.min(rows - h, Math.round(y(p) - dy)))
        position(ghost, t)
        const valid = fits(s.tiles, t, i) && x(p) >= 0 && x(p) <= cols && y(p) >= 0 && y(p) <= rows
        ghost.classList.toggle('ws-invalid', !valid)
        return valid
      }
      preview(e)
      board.onpointermove = (p) => {
        if (p.pointerId === e.pointerId) preview(p)
      }
      board.onlostpointercapture = (p) => {
        if (p.pointerId !== e.pointerId) return
        ghost.remove()
        board.onpointermove = board.onpointerup = board.onlostpointercapture = null
      }
      board.onpointerup = (p) => {
        if (p.pointerId !== e.pointerId) return
        if (!preview(p)) {
          status.textContent = 'Choose an empty space inside the grid.'
          return
        }
        if (i >= 0 && t.col === s.tiles[i].col && t.row === s.tiles[i].row) return
        const next = s.tiles.slice()
        next[i < 0 ? next.length : i] = t
        commit(next)
      }
    }
    paletteBar()
    panel.replaceChildren(header, files, settings, tools, help, board)
  }
  render()
}

export function sandboxTools(sim: Simulation, switchHero: (id: number) => void): () => void {
  const panel = el('details', '', 'ws-sandbox')
  isolateKeys(panel)
  const controls = el('div', '', 'ws-row')
  const initial = sim.progress.hero === 7 ? 7 : sim.hero
  const actor = select(
    'Hero',
    heroes.map((h) => h[0]),
    initial,
    switchHero,
  )
  // The switch callback refreshes the queue, which is mounted after these tools.
  if (initial !== sim.hero)
    queueMicrotask(() => {
      if (panel.isConnected) switchHero(initial)
    })
  const gravity = select('Gravity', ['0×', '0.25×', '0.5×', '1×', '1.5×', '2×'], 3, (i) => {
    const factor = [0, 0.25, 0.5, 1, 1.5, 2][i]
    if ('setGravity' in sim && typeof sim.setGravity === 'function') sim.setGravity(factor)
    else sim.engine.gravity.y = factor
  })
  const pieces = sim.level.pieces
  const target = select(
    'Prop',
    pieces.map((p, i) => `${i + 1}. ${palette[p.mat as Kind]?.[0] ?? p.mat} · ${p.x}, ${p.y}`),
    0,
    () => {},
  )
  function reset(i: number) {
    const p = pieces[i]
    if (!p) return
    // Look up by spawn point so a demolished prop can be rebuilt repeatedly.
    const old = [...sim.objects.values()].find(
      (o) => o.mat === p.mat && o.origin.x === p.x && o.origin.y === p.y,
    )
    if (old) {
      sim.remove(old)
      if (p.mat === 'enemy') sim.enemies--
    }
    sim.add(p.mat, p.x, p.y, p.w, p.h, p.skin, p.boss)
    if (p.mat === 'enemy') sim.endAt = Infinity
  }
  controls.append(
    'Hero',
    actor,
    'Gravity',
    gravity,
    target,
    button(
      'Reset prop',
      () => {
        reset(target.selectedIndex)
        sim.connectCables()
      },
      !pieces.length,
    ),
    button(
      'Reset all',
      () => {
        pieces.forEach((_, i) => reset(i))
        sim.connectCables()
      },
      !pieces.length,
    ),
  )
  panel.append(el('summary', 'Training ∞'), controls)
  panel.open = true
  ;(document.getElementById('game') ?? document.body).append(panel)
  return () => panel.remove()
}
