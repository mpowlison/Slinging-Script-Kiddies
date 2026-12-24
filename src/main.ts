import './style.css'
import './ui.css'
import { $, home } from './home'
import { AudioSystem } from './audio'
import { icon } from './icons'
import { load, save, reset, next, stars, needsVisit } from './progress'
import { consultation, visits, type Appointment } from './clinic'
import './clinic.css'
import { Simulation, step, type Cue } from './physics'
import { Camera } from './camera'
import { Controls } from './input'
import { Effects } from './effects'
import { makeHud, updateHud } from './hud'
import { render } from './render'
import * as screens from './screens'
import { drawAim } from './aim'
import { levels } from './levels'
import { clinicHistory, ending } from './personnel'
import { bindSaves, savePanel } from './saves'
import { canWear, statsPanel, saveStatus } from './progress'
import { preferencesPanel, bindPreferences, mappedKey } from './preferences'
import { workshop, sandboxTools } from './workshop'
import { Session, challenges } from './modes'
import './extra.css'

let session: Session | undefined, disposeTools: (() => void) | undefined
let panel = 0,
  automatic = false,
  reply = 0
const focusHistory: string[] = []
let lastControl = ''
let appointment: Appointment
let walkIn = Math.floor(Math.random() * visits.length)

const p = load(),
  audio = new AudioSystem(),
  field = $<HTMLCanvasElement>('field'),
  ctx = field.getContext('2d')!,
  overlay = $('overlay')
let sim: Simulation | undefined, controls: Controls, fx: Effects
let page = '',
  world = 0,
  chosen = p.hero,
  score = 0,
  accumulator = 0,
  previous = 0,
  painted = 0,
  age = 0,
  starSound = 0,
  toastTime = 0
const history: string[] = []
const announcements: string[] = []
home()
const warning = document.createElement('button')
warning.id = 'save-warning'
warning.hidden = true
warning.dataset.go = 'saves'
$('home').append(warning)
function storageWarning() {
  const status = saveStatus()
  warning.hidden = !/^(Storage unavailable|Not saved|Could not)/.test(status)
  if (!warning.hidden) warning.textContent = status
}
function preferences() {
  audio.configure(p)
  document.body.classList.toggle('reduced', p.reduced)
  document.body.classList.toggle('contrast', p.contrast)
  document.body.classList.toggle('colorblind', p.colorblind)
  document.body.style.setProperty('--text-scale', String(p.textScale))
  storageWarning()
  document.querySelector('#total strong')!.textContent = String(stars(p))
  document.querySelectorAll('[data-go=mute]').forEach((b) => {
    b.innerHTML = icon(p.mute ? 'muted' : 'sound')
    b.setAttribute('aria-label', p.mute ? 'Unmute' : 'Mute')
  })
  if (fx) fx.reduced = p.reduced
  if (session && sim) {
    const copy = sim.progress
    for (const key of [
      'reduced',
      'previousShot',
      'assist',
      'showAngle',
      'showPower',
      'tapAim',
      'autoPower',
    ] as const)
      copy[key] = p[key]
    copy.particleScale = p.particleScale
    copy.shake = p.shake
    if (session.mode === 'blind') copy.previousShot = copy.assist = copy.autoPower = false
    if (session.recording) copy.autoPower = false
  }
}
preferences()
function cue(e: Cue) {
  if (session && e.type === 'badge') return
  if (e.type === 'audio') {
    audio.play(e.text, e.n)
    return
  }
  if (e.type === 'notice' || e.type === 'badge') {
    if (e.type === 'badge') audio.play('unlock')
    announcements.push(e.type === 'badge' ? `<b>ACHIEVEMENT UNLOCKED</b>${e.text}` : e.text)
    return
  }
  if (
    e.type === 'shake' &&
    !p.reduced &&
    p.vibration &&
    navigator.userActivation?.hasBeenActive &&
    document.hasFocus()
  )
    navigator.vibrate?.(14)
  fx.cue(e)
}
function clear() {
  disposeTools?.()
  disposeTools = undefined
  focusHistory.length = history.length = 0
  announcements.length = 0
  $('toast').className = ''
  toastTime = 0
  overlay.hidden = true
  overlay.innerHTML = ''
  $('home').inert = $('game').inert = false
  page = ''
  age = score = accumulator = starSound = 0
}
function menu() {
  clear()
  session = undefined
  sim = undefined
  $('home').hidden = false
  $('game').hidden = true
  $('hud').innerHTML = ''
  preferences()
  audio.scene('menu')
}
function visit(reason: Appointment) {
  appointment = reason
  display('clinic', false)
}
function start(i: number, instant = false) {
  if (!session && needsVisit(p, i)) {
    menu()
    visit({ kind: 'launch', level: i, instant })
  } else launchLevel(i, instant)
}
function launchLevel(i: number, instant: boolean) {
  clear()
  $('home').hidden = true
  $('game').hidden = false
  fx = new Effects(p.reduced)
  sim = session ? session.create(i, p, cue) : new Simulation(i, p, cue)
  if (sim.sandbox) {
    disposeTools = sandboxTools(sim, (id) => {
      if (!sim) return
      sim.queue.fill(id)
      if (sim.phase === 'ready') sim.hero = id
      sim.progress.hero = id
      $('queue').dataset.key = ''
    })
  }
  controls = new Controls(new Camera(field), sim)
  controls.camera.resize()
  controls.camera.intro = !instant
  makeHud(sim)
  $('hud').querySelector<HTMLButtonElement>('[data-go=restart]')!.hidden = session?.mode === 'duel'
  $('hud').classList.toggle('playback', !!session?.recording)
  $('hud').insertAdjacentHTML('beforeend', '<div id="run-label"></div>')
  updateHud(sim, controls, 0)
  paint(0)
  audio.scene('game')
}
function paint(dt: number) {
  if (!sim) return
  render(ctx, sim, controls, fx, dt)
  drawAim(ctx, controls)
  const label = session?.label(sim) ?? ''
  if ($('run-label').textContent !== label) $('run-label').textContent = label
}
function focusMenu(route = '') {
  const buttons = [...overlay.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')]
  const target =
    buttons.find((b) => b.dataset.go === route) ??
    overlay.querySelector<HTMLButtonElement>('.selected,.current:not(:disabled),.action:not(:disabled)') ??
    buttons.find((b) => b.dataset.go !== 'back') ??
    buttons[0]
  target?.focus({ preventScroll: true })
}
function display(name: string, push = true, answer?: 1 | 2) {
  if (push && name !== page) {
    history.push(page)
    focusHistory.push(lastControl)
  }
  page = name
  age = 0
  overlay.dataset.page = page
  overlay.hidden = !page
  $('home').inert = $('game').inert = !!page
  if (!page) {
    overlay.innerHTML = ''
    audio.scene(sim ? 'game' : 'menu')
    return
  }
  if (page === 'clinic' || page === 'advice') {
    overlay.innerHTML = consultation(appointment, answer, p)
    overlay
      .querySelector<HTMLButtonElement>('.answers button, [data-go="discharge"]')
      ?.focus({ preventScroll: true })
    audio.play(answer ? 'error' : 'duck')
    return
  }
  if (sim) controls.reset()
  if (page === 'workshop') {
    workshop(overlay, (stages, sandbox) => {
      session = new Session(sandbox ? 'sandbox' : 'workshop', stages)
      start(0)
    })
    return
  }
  const extra: Record<string, () => string> = {
    more: () =>
      screens.page(
        'MORE',
        `<div class="mode-grid">${[
          ['workshop', 'Workshop'],
          ['challenges', 'Challenges'],
          ['stats', 'Statistics'],
          ['history', 'Clinic History'],
          ['saves', 'Saves'],
          ['preferences', 'Preferences'],
        ]
          .map(([id, title]) => `<button class="chip" data-go="${id}">${title}</button>`)
          .join('')}</div><small>Slinging Script Kiddies • v2.0.0</small>`,
      ),
    stats: () => screens.page('OPERATIONS REPORT', statsPanel(p)),
    history: () => clinicHistory(p),
    ending: () => ending(p),
    challenges: () => screens.page('CHALLENGES', challenges(p), 'wide'),
    saves: () => screens.page('SAVE MANAGEMENT', savePanel()),
    preferences: () => screens.page('PREFERENCES', preferencesPanel(p), 'wide'),
  }
  if (extra[page]) {
    overlay.innerHTML = extra[page]()
    if (page === 'preferences')
      bindPreferences(overlay, p, () => {
        save(p)
        preferences()
      })
    if (page === 'saves') bindSaves(overlay, p)
    screens.animatePortraits(0)
    focusMenu()
    return
  }
  if (page === 'pause') audio.scene('pause')
  if (page === 'result') audio.scene(sim!.phase === 'won' ? 'won' : 'lost')
  overlay.innerHTML =
    page === 'map'
      ? screens.mapView(p, world)
      : page === 'crew'
        ? screens.crew(p, chosen)
        : page === 'badges'
          ? screens.awards(p)
          : page === 'settings'
            ? screens.settings(p)
            : page === 'help'
              ? screens.guide()
              : page === 'pause'
                ? screens.pause(sim!)
                : page === 'result'
                  ? screens.result(sim!, session?.result(sim!))
                  : page === 'intro'
                    ? screens.intro()
                    : screens.page(
                        'RESET EVERYTHING?',
                        `<p>Erase scores, stars, awards, unlocks and settings from this browser? This cannot be undone.</p><div class="choices"><button class="chip" data-go="back">CANCEL</button><button class="chip" data-go="erase">ERASE ALL</button></div>`,
                      )
  if (page === 'intro') {
    panel = p.reduced ? 5 : 0
    automatic = p.introAuto && !p.reduced
    showComic()
  }
  if (page === 'map') screens.paintMap(world, 0, p.reduced)
  if (session?.mode === 'duel') overlay.querySelector('[data-go=restart]')?.remove()
  if (page === 'pause' && session) {
    const exit = overlay.querySelector<HTMLButtonElement>('[data-go=map]')!
    exit.dataset.go = session.custom ? 'workshop' : session.recording ? 'original' : 'challenges'
    exit.textContent = session.custom ? 'WORKSHOP' : session.recording ? 'END REPLAY' : 'CHALLENGES'
  }
  if (page === 'result' && !session && saveStatus().startsWith('Not saved')) {
    const message = document.createElement('button')
    message.className = 'chip'
    message.textContent = 'Not saved • Export backup'
    message.dataset.go = 'saves'
    overlay.querySelector('.results')?.append(message)
  }
  if (page === 'result' && overlay.querySelector('.won') && !p.reduced && p.particleScale) {
    for (let i = 0; i < 65 * p.particleScale; i++) {
      const bit = document.createElement('i')
      bit.className = 'confetti'
      bit.style.cssText = `left:${Math.random() * 99}%;background:${['#ff4077', '#ffdb22', '#a8ff1a', '#29defd'][i % 4]};animation-delay:${Math.random()}s;animation-duration:${1.4 + Math.random() * 1.3}s`
      overlay.append(bit)
    }
  }
  screens.animatePortraits(0)
  focusMenu(page === 'crew' ? `hero:${chosen}` : '')
}
function showComic() {
  overlay.querySelectorAll('article').forEach((a, i) => {
    a.classList.toggle('visible', i <= panel)
    a.classList.toggle('current', i === panel)
  })
  overlay.querySelector<HTMLButtonElement>('[data-go=previousPanel]')!.disabled = panel === 0
  overlay.querySelector('[data-go=nextPanel]')!.textContent = panel === 5 ? 'PLAY' : 'NEXT'
}
function action(route: string) {
  const [id, value] = route.split(':')
  switch (id) {
    case 'challenge': {
      const level = Number($<HTMLSelectElement>('challenge-level').value)
      session = Session.challenge(value, level, p)
      if (!session) {
        $('challenge-error').textContent =
          value === 'boss'
            ? 'Choose a level in a completed world from 1 to 6.'
            : 'Select a level with a data crate.'
        $('challenge-level').focus()
      } else if (value === 'boss') start(level - (level % 5) + 4)
      else start(value === 'friday' ? level - (level % 5) : level)
      break
    }
    case 'pass':
      if (session && sim) {
        session.first = { score: sim.score.value, won: sim.phase === 'won', fate: sim.internFate }
        start(sim.index)
      }
      break
    case 'advance':
      if (sim) start(sim.index + 1)
      break
    case 'watch':
      if (sim && !session) {
        session = new Session('replay', undefined, sim)
        start(sim.index, true)
      }
      break
    case 'original':
      if (session?.recording) {
        sim = session.recording
        session = undefined
        clear()
        controls = new Controls(new Camera(field), sim)
        controls.camera.resize()
        makeHud(sim)
        $('hud').classList.remove('playback')
        $('hud').insertAdjacentHTML('beforeend', '<div id="run-label"></div>')
        updateHud(sim, controls, sim.score.value)
        paint(0)
        display('result', false)
      }
      break
    case 'workshop':
    case 'challenges':
    case 'ending':
      if (sim) menu()
      display(id)
      break
    case 'previousPanel':
    case 'nextPanel':
      automatic = false
      panel = Math.max(0, panel + (id === 'nextPanel' ? 1 : -1))
      if (panel > 5) action('skip')
      else showComic()
      break
    case 'play':
      if (!p.intro) display('intro')
      else start(next(p))
      break
    case 'skip':
      p.intro = true
      save(p)
      start(next(p))
      break
    case 'replayIntro':
      menu()
      display('intro')
      break
    case 'tutorial':
      session = undefined
      start(0)
      break
    case 'home':
      menu()
      break
    case 'back': {
      const route = focusHistory.pop()
      display(history.pop() ?? '', false)
      if (page) focusMenu(route)
      else if (!sim) [...$('home').querySelectorAll('button')].find((b) => b.dataset.go === route)?.focus()
      break
    }
    case 'restart':
      if (sim && session?.mode !== 'duel')
        start(session?.mode === 'friday' ? sim.index - (sim.index % 5) : sim.index, true)
      break
    case 'next':
      if (sim && sim.index < levels.length - 1) start(sim.index + 1)
      break
    case 'visit':
      visit({ kind: 'walkIn', question: walkIn })
      walkIn = (walkIn + 1) % visits.length
      break
    case 'reviewDone':
      display('result', false)
      break
    case 'reply':
      if (page === 'clinic') {
        reply = Number(value)
        display('advice', false, value === '1' ? 1 : 2)
      }
      break
    case 'discharge':
      if (page !== 'advice') break
      if (appointment.kind === 'walkIn') menu()
      else if (appointment.kind === 'review') display('result', false)
      else {
        const { level, instant } = appointment
        if (level > 0 && !p.answers[level]) {
          p.visits = Math.max(p.visits, level)
          p.answers[level] = reply
          save(p)
        }
        launchLevel(level, instant)
      }
      break
    case 'power':
      sim?.power()
      break
    case 'map':
      world = Math.floor((sim?.index ?? next(p)) / 5)
      display(id)
      break
    case 'west':
    case 'east':
      world += id === 'west' ? -1 : 1
      display('map', false)
      break
    case 'level':
      if (+value <= next(p)) {
        session = undefined
        start(+value)
      }
      break
    case 'crew':
      chosen = p.hero
      display(id)
      break
    case 'hero':
      chosen = +value
      display('crew', false)
      break
    case 'costume':
      if (canWear(p, +value)) {
        p.costume = +value
        save(p)
        display('crew', false)
        focusMenu(route)
      }
      break
    case 'choose':
      if (chosen < 6 || (chosen === 6 && p.intern) || (chosen === 7 && p.quack)) {
        p.hero = chosen
        save(p)
        menu()
      }
      break
    case 'mute':
      p.mute = !p.mute
      preferences()
      save(p)
      if (page === 'settings') display('settings', false)
      break
    case 'erase':
      reset(p)
      menu()
      break
    default:
      display(id)
  }
}
function pause() {
  if (sim && !page) display('pause')
}
window.addEventListener('blur', pause)
window.addEventListener('resize', () => {
  if (sim) {
    controls.reset()
    controls.camera.resize()
    paint(0)
  }
})
document.addEventListener('pointerdown', () => audio.unlock(), { capture: true })
document.addEventListener('pointerover', (e) => {
  if (e.target instanceof HTMLButtonElement) audio.play('hover')
})
document.addEventListener('click', (e) => {
  audio.unlock()
  const b = (e.target as Element).closest<HTMLButtonElement>('[data-go]')
  if (!b || b.disabled) return
  lastControl = b.dataset.go!
  b.blur()
  action(lastControl)
  audio.play('click')
})
overlay.addEventListener('input', (e) => {
  const el = e.target as HTMLInputElement,
    key = el.dataset.opt
  if (!key) return
  if (key === 'music' || key === 'voice' || key === 'shake' || key === 'sfx') p[key] = Number(el.value) / 100
  if (key === 'assist' || key === 'contrast' || key === 'mute' || key === 'reduced') p[key] = el.checked
  preferences()
  save(p)
})
field.addEventListener('pointerdown', (e) => {
  if (sim && !page && !session?.recording && e.button === 0) controls.down(e)
})
field.addEventListener('pointermove', (e) => {
  if (sim && !page) controls.move(e)
})
field.addEventListener('pointerup', (e) => {
  if (sim && !page) controls.up(e)
})
field.addEventListener('pointercancel', () => controls.reset())
field.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault()
    if (!page) controls.zoom(Math.exp(-e.deltaY * 0.001))
  },
  { passive: false },
)
document.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.altKey || e.metaKey) return
  audio.unlock()
  if (
    e.defaultPrevented ||
    ((e.target instanceof HTMLSelectElement || e.target instanceof HTMLInputElement) && e.key !== 'Escape')
  )
    return
  const key = sim && (!page || page === 'pause' || page === 'result') ? mappedKey(e, p) : e.key
  const k = key.toLowerCase()
  if (page && k.startsWith('arrow') && e.target instanceof HTMLButtonElement) {
    const buttons = [...overlay.querySelectorAll('button:not(:disabled)')].filter(
      (b): b is HTMLButtonElement => b instanceof HTMLButtonElement && !!b.offsetWidth,
    )
    const i = buttons.indexOf(e.target)
    if (i >= 0) {
      e.preventDefault()
      buttons[(i + (k === 'arrowleft' || k === 'arrowup' ? -1 : 1) + buttons.length) % buttons.length].focus()
    }
    return
  }
  if (k === 'm' && !e.repeat) {
    action('mute')
    return
  }
  if (
    page === 'intro' &&
    (k === 'escape' || ([' ', 'enter'].includes(k) && !(e.target instanceof HTMLButtonElement)))
  ) {
    e.preventDefault()
    action('skip')
    return
  }
  if (k === 'escape' || (k === 'p' && sim)) {
    if (!e.repeat) {
      if (!page) pause()
      else if (page === 'clinic' || page === 'advice') {
        if (appointment.kind === 'review') display('result', false)
        else menu()
      } else if (page === 'result') menu()
      else action('back')
    }
    return
  }
  if (k === 'r' && sim && (!page || page === 'pause' || page === 'result') && !e.repeat) {
    action('restart')
    return
  }
  if (page || session?.recording || e.target instanceof HTMLButtonElement) return
  if (sim) {
    if (k === ' ') {
      e.preventDefault()
      controls.powerUp()
    } else if (k.startsWith('arrow') || k === 'enter') {
      e.preventDefault()
      if (k !== 'enter' || !e.repeat) controls.keyboard(key)
    }
  } else if (k === 'enter' && !e.repeat) action('play')
})
function frame(now: number) {
  const dt = Math.min(0.07, (now - previous) / 1000)
  previous = now
  age += dt
  if (toastTime > 0) {
    toastTime -= dt
    if (toastTime <= 0) $('toast').className = ''
  } else if (announcements.length) {
    $('toast').innerHTML = announcements.shift()!
    $('toast').className = 'show'
    toastTime = 1.85
  }
  if (page === 'intro') {
    if (automatic && age >= 3) {
      age = 0
      if (++panel > 5) action('skip')
      else showComic()
    }
  } else if (page === 'result' && sim) {
    $('finalScore').textContent = Math.round(
      sim.score.value * (p.reduced ? 1 : 1 - (1 - Math.min(1, age)) ** 3),
    ).toLocaleString()
    if (starSound < sim.score.rating && age > starSound * 0.23) {
      audio.play('star', starSound++)
    }
  } else if (!page && sim) {
    if (sim.freeze > 0) sim.freeze -= dt
    else accumulator += dt * 1000 * p.gameSpeed * (sim.time < sim.slowUntil && !p.reduced ? 0.4 : 1)
    while (accumulator >= step && sim.freeze <= 0) {
      session?.beforeTick(sim)
      sim.tick()
      accumulator -= step
      if (p.reduced) sim.freeze = 0
    }
    fx.step(dt)
    score += (sim.score.value - score) * Math.min(1, dt * 12)
    paint(dt)
    updateHud(sim, controls, score)
    if (sim.phase === 'won' || sim.phase === 'lost') {
      if (p.clinicMode === 'review' && !session?.recording && !sim.sandbox) {
        visit({
          kind: 'review', won: session ? session.result(sim).passed : sim.phase === 'won',
          shots: sim.used, score: sim.score.value, enemies: sim.enemies,
        })
      } else display('result', false)
    }
  }
  if (now - painted > 75 && (sim || page)) {
    painted = now
    screens.animatePortraits(p.reduced ? 0 : now / 1000)
    if (page === 'map' && !p.reduced) screens.paintMap(world, now / 1000, false)
  }
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
