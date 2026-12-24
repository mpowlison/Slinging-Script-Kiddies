import { clinicModes, type Progress } from './progress'
import './preferences.css'

const toggles = {
  previousShot: 'Show previous shot',
  showAngle: 'Show angle',
  showPower: 'Show power',
  tapAim: 'Tap to aim',
  autoPower: 'Auto-activate ability',
  vibration: 'Vibration',
  introAuto: 'Auto-play intro',

  colorblind: 'Colorblind mode',
}
const sliders = [
  ['gameSpeed', 'Game speed', 50, 100],
  ['particleScale', 'Particles', 0, 100],
  ['textScale', 'Text size', 85, 125],
] as const
const actions = [
  ['left', 'ArrowLeft'],
  ['right', 'ArrowRight'],
  ['up', 'ArrowUp'],
  ['down', 'ArrowDown'],
  ['launch', 'Enter'],
  ['power', 'Space', ' '],
  ['restart', 'KeyR', 'r'],
  ['pause', 'KeyP', 'p'],
  ['mute', 'KeyM', 'm'],
] as const

export function mappedKey(e: KeyboardEvent, p: Progress): string {
  for (const [action, code, key = code] of actions) {
    if (p.keys[action] === e.code) return key
  }
  // A remapped action must no longer fire from its original key.
  return actions.some(
    ([action, code, key = code]) => p.keys[action] && key.toLowerCase() === e.key.toLowerCase(),
  )
    ? ''
    : e.key
}

export function preferencesPanel(p: Progress): string {
  return `<section class="preferences">
    <label for="clinic-mode">Psychiatric Consultation Frequency</label>
    <select id="clinic-mode" data-pref="clinicMode" aria-describedby="clinic-explanation">
      ${Object.entries(clinicModes).map(([id, name]) => `<option value="${id}" ${id === p.clinicMode ? 'selected' : ''}>${name}</option>`).join('')}
    </select>
    <small id="clinic-explanation"></small>
    <div class="settings">
    ${Object.entries(toggles)
      .map(
        ([name, label]) =>
          `<label>${label}<input type="checkbox" data-pref="${name}" ${p[name as keyof typeof toggles] ? 'checked' : ''}></label>`,
      )
      .join('')}
    ${sliders.map(([name, label, min, max]) => `<label><span>${label} <output>${Math.round(p[name] * 100)}%</output></span><input type="range" data-pref="${name}" min="${min}" max="${max}" value="${Math.round(p[name] * 100)}"></label>`).join('')}
  </div><h4>Keyboard</h4><small>Choose an action, then press a key. Esc cancels. Shared keys swap.</small>
  <div class="bindings">${actions.map(([action, code]) => `<button type="button" class="chip" data-bind="${action}">${action} <kbd>${p.keys[action] ?? code}</kbd></button>`).join('')}</div>
  <button type="button" class="chip" data-reset-keys>Reset keys</button></section>`
}

export function bindPreferences(root: HTMLElement, p: Progress, changed: () => void): void {
  const panel = root.querySelector<HTMLElement>('.preferences')
  if (!panel) return
  const frequency = panel.querySelector<HTMLSelectElement>('#clinic-mode')!
  const explanation = panel.querySelector<HTMLElement>('#clinic-explanation')!
  const descriptions = {
    mandatory: 'Before every campaign attempt, including retries and replays.',
    new: 'Once before each new campaign level after the first.',
    review: 'After each win or loss, with advice about your performance.',
    off: 'No automatic appointments. You can still visit from the main menu.',
  }
  explanation.textContent = descriptions[p.clinicMode]
  frequency.onchange = () => {
    p.clinicMode = frequency.value as Progress['clinicMode']
    explanation.textContent = descriptions[p.clinicMode]
    changed()
  }
  for (const input of panel.querySelectorAll<HTMLInputElement>('input[data-pref]')) {
    input.oninput = () => {
      const name = input.dataset.pref!
      if (input.type === 'checkbox') p[name as keyof typeof toggles] = input.checked
      else {
        p[name as (typeof sliders)[number][0]] = input.valueAsNumber / 100
        input.parentElement!.querySelector('output')!.value = `${input.value}%`
      }
      changed()
    }
  }
  const buttons = panel.querySelectorAll<HTMLButtonElement>('[data-bind]')
  const refresh = () =>
    actions.forEach(([action, code], i) => {
      buttons[i].querySelector('kbd')!.textContent = p.keys[action] ?? code
    })
  actions.forEach(([action, code], i) => {
    const button = buttons[i]
    button.onclick = () => {
      button.focus()
      button.querySelector('kbd')!.textContent = 'Press key…'
      button.onblur = () => {
        button.onkeydown = null
        refresh()
      }
      button.onkeydown = (e) => {
        if (e.key === 'Tab') return
        e.stopPropagation()
        e.preventDefault()
        if (e.key === 'Escape') return button.blur()
        if (
          e.repeat ||
          e.ctrlKey ||
          e.metaKey ||
          e.altKey ||
          /^(Shift|Control|Meta|Alt|Unidentified)/.test(e.code) ||
          !/^[A-Z][A-Za-z0-9]{1,47}$/.test(e.code)
        )
          return
        const other = actions.find(([a, c]) => (p.keys[a] ?? c) === e.code)
        if (other) p.keys[other[0]] = p.keys[action] ?? code
        p.keys[action] = e.code
        button.onkeydown = null
        refresh()
        changed()
      }
    }
  })
  panel.querySelector<HTMLButtonElement>('[data-reset-keys]')!.onclick = () => {
    p.keys = {}
    refresh()
    changed()
  }
}
