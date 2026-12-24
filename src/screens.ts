import { actor, type Mood } from './cast'
import { icon } from './icons'
import { $ } from './home'
import { badges, needsVisit, next, stars, starFeedback, type Progress } from './progress'
import { levels, worlds } from './levels'
import { heroSkin, villains, pick } from './roster'
export { personnel as crew } from './personnel'
import { drawWorld } from './worlds'
import type { Simulation } from './physics'
const go = (route: string, label: string, cls = 'chip') =>
  `<button class="${cls}" data-go="${route}">${label}</button>`
export const round = (name: string, route = name, label = name) =>
  `<button class="round" data-go="${route}" aria-label="${label}">${icon(name)}</button>`
export const portrait = (id: number, mood: Mood = 'idle', className = 'portrait', costume = 0) =>
  `<canvas width="270" height="270" class="${className}" data-costume="${costume}" data-actor="${id}" data-mood="${mood}" aria-hidden="true"></canvas>`
export function animatePortraits(t: number) {
  for (const el of document.querySelectorAll<HTMLCanvasElement>('[data-actor]')) {
    if (!el.offsetWidth) continue
    const ctx = el.getContext('2d')!
    ctx.clearRect(0, 0, 270, 270)
    actor(
      ctx,
      Number(el.dataset.actor),
      135,
      135,
      253,
      t,
      el.dataset.mood as Mood,
      0,
      Number(el.dataset.costume ?? 0),
    )
  }
}
export function page(title: string, body: string, cls = '') {
  return `<section class="panel ${cls}"><header><h2>${title}</h2>${round('close', 'back', 'Back')}</header>${body}</section>`
}
const rating = (n: number) =>
  `<div class="rating" aria-label="${n} stars">${Array.from({ length: 3 }, (_, k) => `<i class="${k < n ? '' : 'empty'}">${icon('star')}</i>`).join('')}</div>`
export function mapView(p: Progress, w: number) {
  const level = w * 5,
    highest = next(p)
  const path = [52, 29, 59, 37, 53]
  return page(
    'LEVEL SELECT',
    `<div class="map-top"><button class="round" data-go="west" aria-label="Previous world" ${!w ? 'disabled' : ''}>${icon('back')}</button><div><small>WORLD ${w + 1} / ${worlds.length}</small><h3>${worlds[w]}</h3></div><button class="round" data-go="east" aria-label="Next world" ${w === worlds.length - 1 ? 'disabled' : ''}>${icon('next')}</button></div>
 <div class="map"><canvas id="mapArt" width="1440" height="810"></canvas><svg class="route" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M11 52L30 29L49 59L68 37L87 53" fill="none" stroke="#a0fbff" stroke-width="5" stroke-dasharray="5 10" vector-effect="non-scaling-stroke"/></svg>
 ${path
   .map((y, k) => {
     const i = level + k,
       locked = i > highest
     return `<button class="node ${i === highest ? 'current' : ''}" title="${levels[i].title}" aria-label="${i + 1}: ${levels[i].title}, ${p.stars[i]} stars${!locked && needsVisit(p, i) ? ', therapy required' : ''}" style="left:${11 + k * 19}%;top:${y}%" data-go="level:${i}" ${locked ? 'disabled' : ''}>${locked ? icon('lock') : p.clinicMode === 'new' && needsVisit(p, i) ? icon('duck') : k === 4 ? icon('skull') : i + 1}${rating(p.stars[i])}</button>`
   })
   .join('')}</div>
 <footer>${icon('skull')} ${villains[w] ?? 'Orbital Administrator'} <span>${p.intern ? 'Intern unlocked!' : `${stars(p)} / 15 stars • Unlock the Intern`}</span></footer>`,
    'wide',
  )
}
export function paintMap(w: number, t: number, still: boolean) {
  drawWorld($<HTMLCanvasElement>('mapArt').getContext('2d')!, w, t, 0, still)
}
export function awards(p: Progress) {
  return page(
    `AWARDS <small>${p.badges.length} / ${badges.length}</small>`,
    `<div class="awards">${badges.map(([name, desc, badge], i) => `<article class="${p.badges.includes(i) ? 'unlocked' : ''}"><i>${icon(badge)}</i><div><h4>${name}</h4><p>${desc}</p></div></article>`).join('')}</div><footer>${icon('duck')}${p.ducks.length} ducks • ${p.data.length} data crates <span>${stars(p)} / ${levels.length * 3} stars</span></footer>`,
    'wide',
  )
}
export function settings(p: Progress) {
  const sliders = ['music', 'sfx', 'voice', 'shake'] as const,
    checks = ['mute', 'assist', 'reduced', 'contrast'] as const
  return page(
    'SETTINGS',
    `<div class="settings">${sliders.map((k, i) => `<label>${['Music', 'Sound effects', 'Character sounds', 'Camera shake'][i]}<input aria-label="${k}" data-opt="${k}" type="range" min="0" max="100" value="${Math.round(p[k] * 100)}"></label>`).join('')}
 ${checks.map((k, i) => `<label>${['Mute all', 'Trajectory guide', 'Reduced motion', 'High contrast'][i]}<input data-opt="${k}" type="checkbox" ${p[k] ? 'checked' : ''}></label>`).join('')}</div>
 <div class="choices">${go('help', 'HOW TO PLAY')}${go('replayIntro', 'REPLAY INTRO')}</div><div class="choices">${go('preferences', 'PREFERENCES')}${go('saves', 'SAVES')}</div>${go('confirm', 'Reset progress', 'danger')}`,
  )
}
export function guide() {
  return page(
    'HOW TO PLAY',
    `<div class="guide"><h3>Employee Launch System 3000</h3><small>“HR has not approved this.”</small><p>Drag back anywhere to aim. Pull further for power. Release to launch. Knock out every hacker before you run out of defenders.</p><p>Tap during flight to activate your power. For Mel, tap a target after she bounces. Smash data crates and collect ducks for bonuses. Hit a hanging weight to drop it on the fort.</p><p>Pinch or scroll to zoom. Arrow keys aim and adjust power. Enter fires. Space activates your ability.</p><p>R · Restart &nbsp; P / Esc · Pause &nbsp; M · Mute</p><p>Three stars: clear in one shot, or use at most half your team (rounded up) and complete the objective or reach the score target. Choose Inspect or Pause for exact requirements.</p></div>${go('tutorial', 'PLAY TUTORIAL', 'action')}`,
  )
}
export function pause(s: Simulation) {
  return page(
    'PAUSED',
    `<small>${s.level.title.replaceAll('&', '&amp;').replaceAll('<', '&lt;')}</small><p>${starFeedback(s)}</p><div class="pause-choices">${go('back', icon('play') + 'RESUME', 'action')}${go('restart', 'RESTART')}${go('map', 'LEVELS')}${go('settings', 'SETTINGS')}${go('home', 'MAIN MENU')}</div>`,
  )
}
const cheers = [
  'INCIDENT RESOLVED!',
  'THREAT NEUTRALIZED!',
  'TICKET CLOSED. FINALLY.',
  'THAT’LL BE IN THE MONTHLY REPORT.',
  'YOU’VE EARNED A PIZZA PARTY!',
  'MANAGEMENT TOOK ALL THE CREDIT!',
]
const fails = [
  'HAVE YOU TRIED LAUNCHING HARDER?',
  'TASK FAILED SUCCESSFULLY.',
  'YOUR REQUEST HAS BEEN DENIED.',
  'CONTACT YOUR ADMINISTRATOR.',
  'ROOT CAUSE: YOU.',
  'LET’S PRETEND THAT NEVER HAPPENED.',
]
export function result(s: Simulation, special?: import('./modes').Outcome) {
  const won = special?.passed ?? s.phase === 'won',
    q = s.score
  const final = s.index === levels.length - 1
  const route = special?.route ?? (!won ? 'restart' : final ? 'ending' : 'next')
  const label =
    special?.label ??
    (!won ? 'TRY AGAIN' : final ? 'CREDITS' : needsVisit(q.p, s.index + 1) ? 'SEE DR. QUACK' : 'NEXT LEVEL')
  return `<section class="panel results ${won ? 'won' : ''}"><h2>${special ? 'RUN REPORT' : won ? (final ? 'INTERNET SAVED!' : pick(cheers)) : pick(fails)}</h2>
    ${won && !special ? rating(q.rating) : ''}<div class="celebrate">${portrait(heroSkin(s.hero), won ? 'won' : 'hit', 'feature', q.p.costume)}${won ? '' : portrait(7 + (s.level.world % 6), 'won', 'feature')}</div>
    <strong id="finalScore">0</strong>${special ? '' : `<small>BEST ${q.p.best[s.index].toLocaleString()}</small>`}
    <p>${special?.summary ?? (won ? `${s.queue.length} unused • +${1500 * s.queue.length} ${q.objective ? ' • Objective +2500' : ''}<br>${starFeedback(s)}` : `${s.enemies} still online. Try aiming at the supports.`)}</p>
    <div class="choices">${route !== 'restart' && route !== 'pass' ? round('restart', 'restart', 'Retry') : ''}${go(route, label, 'action')}${special ? go('home', 'MENU') : round('map', 'map', 'Level map')}</div>
    ${special ? '' : go('watch', 'WATCH REPLAY')}</section>`
}
export function intro() {
  const panels = [
    ['3:47 AM', 'Security Operations. Still here.'],
    ['ALERT #47,392', 'Dave has left the chat. Emotionally.'],
    ['From: The CEO', 'Is this suspicious? Definitely_Not_A_Virus.exe'],
    ['OUT OF COFFEE', 'The last line of defense has fallen.'],
    ['Office chairs. Springs.', 'A terrible idea forms.'],
    ['“That’s it.”', '“We’re going to their place.”'],
  ]
  return `<div class="comic">${panels.map(([title, text], i) => `<article>${i === 2 ? icon('mail') : i === 3 ? icon('cup') : i === 0 ? icon('server') : portrait([0, 0, 0, 0, 2, 0][i], i === 1 ? 'panic' : 'aim')}<div><h3>${title}</h3><p>${text}</p></div></article>`).join('')}<img src="./logo.svg" alt="Slinging Script Kiddies"></div><div class="comic-controls">${go('previousPanel', 'PREVIOUS')}${go('nextPanel', 'NEXT')}${go('skip', 'SKIP  ›', 'chip skip')}</div>`
}
