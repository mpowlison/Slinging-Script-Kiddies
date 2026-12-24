import { city } from './skyline'
import { icon } from './icons'
export const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const tags = [
  'Defense was never this offensive.',
  'Powered by caffeine and unresolved tickets.',
  'Zero trust. Maximum rage.',
  'Your incident has been escalated.',
  'Finally, a productive use for meetings.',
  'The firewall was just the beginning.',
  'Now with 40% more emotional damage.',
  'Because someone clicked the link. Again.',
]
export function home() {
  city($('city'))
  document
    .querySelectorAll<HTMLElement>('[data-icon]')
    .forEach((el) => (el.innerHTML = icon(el.dataset.icon!)))
  let seed = 15
  const rand = () => (seed = (seed * 48271) % 2147483647) / 2147483647
  for (let i = 0; i < 65; i++) {
    const el = document.createElement('div')
    const x = i < 7 ? [6, 44, 39, 1, 90, 95, 51][i] : 100 * rand(),
      y = i < 7 ? [26, 13, 86, 63, 76, 32, 78][i] : rand() * 100
    el.className = i < 4 ? 'paper' : i < 7 ? 'keycap' : 'fleck'
    if (i >= 4 && i < 7) el.textContent = ['ESC', 'F1', '!'][i - 4]
    el.style.cssText = `left:${x}%;top:${y}%;--turn:${rand() * 100 - 50}deg;animation-delay:-${rand() * 7}s;--size:${rand() * 0.45 + 0.52};color:${['#00edff', '#ff4fa4', '#ffda53'][i % 3]}`
    $('bits').append(el)
  }
  let i = 0
  setInterval(() => {
    if (!$('home').hidden && !document.body.classList.contains('reduced') && $('overlay').hidden) {
      $('tag').textContent = tags[++i % tags.length]
      $('tag').animate([{ opacity: 0 }, { opacity: 1 }], 400)
    }
  }, 6800)
  window.addEventListener('pointermove', (e) => {
    if ($('home').hidden || document.body.classList.contains('reduced')) return
    $('home').style.setProperty('--dx', `${16 * (e.clientX / innerWidth - 0.5)}px`)
    $('home').style.setProperty('--dy', `${16 * (e.clientY / innerHeight - 0.5)}px`)
  })
}
