import { visits } from './clinic'
import { canWear, stars, type Progress } from './progress'
import { employees, heroes, heroSkin } from './roster'
import './clinic.css'
import './personnel.css'

const wardrobe = [
  ['Office casual', ''],
  ['Safety third', '15 stars'],
  ['Space cadet', '45 stars'],
  ['Executive royalty', 'Clear campaign'],
]
const menu = '<button class="chip" data-go="home">MENU</button>'
const portrait = (id: number, mood = 'idle', costume = 0) =>
  `<canvas width="270" height="270" class="portrait" data-actor="${heroSkin(id)}" data-mood="${mood}" data-costume="${costume}" aria-hidden="true"></canvas>`

function report(p: Progress, id: number) {
  const first = p.answers.filter((n) => n === 1).length
  const second = p.answers.filter((n) => n === 2).length
  const finding =
    first + second === 0
      ? 'Intake incomplete. Patient may be a very convincing coat.'
      : first === second
        ? 'Perfectly balanced. I suspect the patient is taking turns with a colleague.'
        : first > second
          ? 'Favors the first available exit. Seat near a door, never near an airlock.'
          : 'Insists on a second opinion. Fortunately I have a second invoice.'
  const prognosis =
    p.stars.filter((n) => n === 3).length >= 5
      ? 'Persistent overachievement. Leave one corner of the fitted sheet untucked tonight.'
      : p.ducks.length >= 3
        ? 'Strong support flock. Take two ducks and call me in the morning.'
        : 'Try an eight-hour screen break. Older textbooks call this sleep.'
  return `<details class="psych"><summary>Psychological report • ${heroes[id][0]}</summary>
    <p>${employees[id].note}</p><small>Team intake • ${first} first choices / ${second} second choices</small>
    <p>${finding} ${prognosis}</p><small>Signed, Dr. Quack • License pending lamination</small></details>`
}

export function personnel(p: Progress, chosen: number): string {
  const [name, role, power, description, line] = heroes[chosen]
  const file = employees[chosen]
  const locked =
    chosen === 6 && !p.intern
      ? `15 stars required • ${stars(p)} earned`
      : chosen === 7 && !p.quack
        ? 'Clear the campaign to recruit Dr. Quack'
        : ''
  const outfit = canWear(p, p.costume) ? p.costume : 0
  return `<section class="panel files"><header><h2>PERSONNEL</h2>${menu}</header>
    <div class="roster">${heroes
      .map(([label], i) => {
        const sealed = (i === 6 && !p.intern) || (i === 7 && !p.quack)
        return `<button data-go="hero:${i}" aria-label="${label}${sealed ? ' (locked)' : ''}" aria-pressed="${chosen === i}" class="${chosen === i ? 'selected' : ''}">${portrait(i, 'idle', outfit)}${sealed ? '<span>LOCKED</span>' : ''}</button>`
      })
      .join('')}</div>
    <article class="record"><figure>${portrait(chosen, 'won', outfit)}<figcaption>${file.pose}</figcaption></figure>
      <div><small>FILE 0${chosen + 1} • ${p.heroWins[chosen]} wins</small><h3>${name}</h3><small>${role}</small>
      <h4>${power}</h4><p>${description}</p><q>${line}</q></div></article>
    ${locked ? `<strong>${locked}</strong>` : `<button class="action" data-go="choose">SELECT ${name.toUpperCase()}</button>`}
    <div class="wardrobe" role="group" aria-label="Team costume">${wardrobe
      .map(([title, goal], i) => {
        const available = canWear(p, i)
        return `<button class="chip" data-go="costume:${i}" aria-pressed="${outfit === i}" ${available ? '' : 'disabled'}>${title}<small>${available ? (outfit === i ? 'Wearing' : 'Equip') : goal}</small></button>`
      })
      .join('')}</div>
    <div class="memo"><h4>Performance review</h4><p>${file.bio}</p><p><b>Incident on file:</b> ${file.incident}</p></div>
    ${report(p, chosen)}</section>`
}

export function clinicHistory(p: Progress): string {
  const entries = visits.flatMap(([question, a, b], index) => {
    const answer = p.answers[index + 1]
    if (answer !== 1 && answer !== 2) return []
    const [reply, advice] = answer === 1 ? a : b
    return [`<details><summary>${index + 1}. ${question}</summary><q>${reply}</q><p>${advice}</p></details>`]
  })
  return `<section class="panel files"><header><h2>CLINIC HISTORY</h2>${menu}</header>
    <small>${entries.length} of ${visits.length} consultations on file • No refunds</small>
    ${report(p, p.hero)}${entries.reverse().join('') || '<p>No answers on file. The shredder denies involvement.</p>'}</section>`
}

export function ending(p: Progress): string {
  const panels = [
    [p.hero, 'won', '17:00 • Orbit', '“We did it! Every ticket on Earth is closed.”'],
    [5, 'panic', '17:01 • Help desk', '“Someone just opened a ticket from the Moon.”'],
    [6, 'smug', '17:02 • Day one', '“I marked the Moon out of scope.”'],
    [7, 'won', '17:03 • Discharge', '“Excellent boundaries. Now scoot over. It’s my turn in the sling.”'],
  ] as const
  const stats = [
    ['Stars', `${stars(p)}/${p.stars.length * 3}`],
    ['Best scores combined', p.best.reduce((a, b) => a + b, 0)],
    ['Launches in finished runs', p.shots],
    ['One-shot wins', p.oneShots],
    ['Ducks found', p.ducks.length],
    ['Racks retired', p.racks],
  ]
  return `<section class="panel files finale"><header><h2>OUT OF OFFICE</h2>${menu}</header>
    <div class="strip">${panels.map(([id, mood, caption, text]) => `<article>${portrait(id, mood, id === p.hero ? p.costume : 0)}<div><h4>${caption}</h4><p>${text}</p></div></article>`).join('')}</div>
    <h3>Campaign complete!</h3><small>Dr. Quack &amp; Executive royalty unlocked</small>
    <dl>${stats.map(([title, value]) => `<div><dt>${title}</dt><dd>${value.toLocaleString()}</dd></div>`).join('')}</dl>
    <div class="credits"><h4>Credits</h4><p>Slinging Script Kiddies © 2026 Michael Powlison</p>
    <p>Physics • Matter.js<br>Type • Lilita One &amp; Rubik<br>Stunts • ${heroes.map(([name]) => name).join(', ')}<br>Launch director • You</p></div>
    <div class="memo"><h4>Post-credits • 17:04</h4><p>From: The Moon<br>“Thanks for the quick response. Unfortunately this didn’t solve my issue.”</p><b>Ticket reopened. Assigned to: Earth.</b></div>
    <button class="action" data-go="challenges">CHALLENGES</button></section>`
}
