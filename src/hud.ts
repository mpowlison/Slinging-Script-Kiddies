import { icon } from './icons'

import { $ } from './home'
import { round, portrait } from './screens'
import { combos, starFeedback } from './progress'
import { heroes, heroSkin } from './roster'
import type { Simulation } from './physics'
import type { Controls } from './input'
export function makeHud(s: Simulation) {
  $('hud').innerHTML =
    `<div class="hud-left">${round('pause')}${round('restart')}${round(s.score.p.mute ? 'muted' : 'sound', 'mute', 'Sound')}</div><div class="scoreboard"><small>SCORE</small><strong id="score">0</strong><small id="combo"></small></div><div class="level-info"><div>${s.level.world + 1}–${(s.index % 5) + 1} ${icon('skull')} <b id="enemies">${s.enemies}</b></div><small>${s.level.objective}</small></div><div id="queue"></div><button id="special"></button><div id="hint" role="status"></div>
        <style>
          #aim-tools { position:absolute; top:calc(max(env(safe-area-inset-top), var(--gap)) + clamp(54px, 8vmin, 76px)); left:var(--gap); display:flex; gap:6px; flex-wrap:wrap; max-width:94vw }
          #aim-tools button { min-width:44px; min-height:44px; padding:5px 10px; background:#20194c; border:2px solid #66fffb; border-radius:14px; font:18px var(--display); color:white }
          #aim-tools button:focus-visible { outline:3px solid white }
          #aim-tools #launch { background:var(--gold); color:#080d2b; border-color:white }
          #aim-tools [hidden] { display:none }
          @media (orientation:portrait) { #aim-tools { top:auto; bottom:30%; left:3%; width:94%; justify-content:center } }
          @media (orientation:landscape) { #hud #hint { bottom:max(12%, 64px); width:max-content; max-width:85vw } }
        </style>
        <div id="aim-tools" role="group" aria-label="Aim and inspect">
          <button id="inspect">Inspect</button>
          <button id="less" aria-label="Decrease launch power">−</button>
          <button id="more" aria-label="Increase launch power">+</button>
          <button id="launch">Launch</button><button id="cancel-aim">Cancel</button>
        </div>`
}
function update(id: string, text: string) {
  const el = $(id)
  if (el.textContent !== text) el.textContent = text
}
export function updateHud(s: Simulation, controls: Controls, score: number) {
  controls.update()
  const prefs = s.score.p,
    inspecting = !!controls.camera.inspection,
    q = s.score,
    flight = s.phase === 'flight',
    ready = s.phase === 'ready'
  const tools = $('aim-tools')
  if (!tools.dataset.bound) {
    tools.dataset.bound = 'true'
    $('inspect').onclick = () => {
      controls.inspect()
      $('inspect').blur()
    }
    $('less').onclick = () => controls.keyboard('ArrowLeft')
    $('more').onclick = () => controls.keyboard('ArrowRight')
    $('launch').onclick = () => controls.fire()
    $('cancel-aim').onclick = () => controls.reset()
    $('special').onclick = () => controls.powerUp()
  }
  const mode = !ready ? 'flight' : inspecting ? 'inspect' : prefs.tapAim && controls.aiming ? 'tap' : 'ready'
  if (tools.dataset.mode !== mode) {
    tools.dataset.mode = mode
    tools.style.display = ready ? '' : 'none'
    update('inspect', inspecting ? 'Return to sling' : 'Inspect')
    for (const id of ['less', 'more', 'launch', 'cancel-aim']) $(id).hidden = mode !== 'tap'
  }
  update('score', Math.round(score).toLocaleString())
  update('enemies', String(s.enemies))
  update('combo', q.combo >= 2 && s.time - q.last < 1.25 ? `${q.combo}× ${combos[q.combo]}` : '')
  const key = s.used + ':' + s.phase
  if ($('queue').dataset.key !== key) {
    $('queue').dataset.key = key
    $('queue').innerHTML = (flight ? [s.hero, ...s.queue] : s.queue)
      .map(
        (id, i) =>
          `<div class="${!i ? 'selected' : ''}" title="${heroes[id][0]}">${portrait(heroSkin(id), 'idle', 'portrait', prefs.costume)}</div>`,
      )
      .join('')
  }
  const btn = $<HTMLButtonElement>('special'),
    isMel = s.hero === 5,
    usable = !s.noPower && flight && !!s.projectile && !!s.enemies && !s.usedPower && (!isMel || s.bounced)
  const msg = s.noPower
    ? 'Disabled'
    : ready
      ? prefs.autoPower
        ? 'Auto power'
        : 'Tap in flight'
      : s.usedPower
        ? 'Deployed'
        : !s.projectile || !s.enemies
          ? 'Settling…'
          : isMel
            ? s.bounced
              ? 'Tap or Enter'
              : 'Wait for bounce'
            : 'Tap or Space!'
  if (btn.dataset.msg !== msg || btn.dataset.hero !== String(s.hero)) {
    btn.dataset.msg = msg
    btn.dataset.hero = String(s.hero)
    btn.disabled = !usable
    btn.innerHTML = `${icon('bolt')}<span>${heroes[s.hero][2]}<small>${msg}</small></span>`
  }
  let hint = ''
  if (ready && inspecting) {
    const item = controls.inspected
    if (item) {
      const name = item.boss ? 'Boss' : item.mat === 'enemy' ? 'Hacker' : item.mat.replace(/([A-Z])/g, ' $1')
      const condition = Number.isFinite(item.max) ? `${Math.ceil(100 * item.hp / item.max)}% intact` : 'Unbreakable'
      hint = `${name.toUpperCase()} • ${condition} • Tap empty space for goals`
    } else hint = 'Drag to pan • Tap or Space to examine' + (s.sandbox ? '' : ' • ' + starFeedback(s))
  }
  else if (ready && controls.aiming) {
    const parts = [
      prefs.tapAim
        ? 'Tap to adjust • Launch to fire'
        : controls.origin
          ? 'Release to launch'
          : 'Enter to launch',
    ]
    if (prefs.showAngle) parts.push(`${Math.round((controls.angle * 180) / Math.PI)}°`)
    if (prefs.showPower) parts.push(`${Math.round((controls.power / 23) * 100)}% power`)
    hint = parts.join(' • ')
  } else if (ready) {
    const instruction = prefs.tapAim ? 'Tap to aim' : 'Drag back to aim'
    hint = `${instruction} • ${s.noPower ? 'Powers disabled' : heroes[s.hero][3]}`
  } else if (flight && !s.noPower && !s.usedPower && s.projectile && s.enemies) {
    hint = isMel
      ? `Arrows select • ${s.bounced ? 'Enter or tap a target' : 'Wait for bounce'}`
      : heroes[s.hero][3]
  }
  update('hint', hint)
}
