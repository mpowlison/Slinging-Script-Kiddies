import { parseProgress, save, saveStatus, stars, type Progress } from './progress'
export { statsPanel } from './progress'

const format = 'slingingScriptKiddies'
const maxBytes = 128 * 1024

export function savePanel(): string {
  return `<section class="saves"><p role="status" data-save-status>${saveStatus()}</p>
    <div class="choices"><button type="button" class="chip" data-export>Export save</button>
    <button type="button" class="chip" data-import>Import save</button></div>
    <input hidden type="file" accept=".json,application/json" data-backup></section>`
}

async function readBackup(file: File): Promise<Progress> {
  if (!file.size || file.size > maxBytes) throw new Error('Invalid file size')
  const raw = JSON.parse(await file.text())
  if (!raw || typeof raw !== 'object') throw new Error('Invalid backup')
  if ('format' in raw || 'version' in raw || 'progress' in raw) {
    if (raw.format !== format || raw.version !== 1) throw new Error('Unsupported backup')
    return parseProgress(raw.progress)
  }
  return parseProgress(raw)
}

export function bindSaves(root: HTMLElement, p: Progress): void {
  const output = root.querySelector<HTMLElement>('[data-save-status]')
  const download = root.querySelector<HTMLButtonElement>('[data-export]')
  const upload = root.querySelector<HTMLButtonElement>('[data-import]')
  const input = root.querySelector<HTMLInputElement>('[data-backup]')
  if (!output || !download || !upload || !input) return
  download.onclick = () => {
    try {
      const exportedAt = new Date().toISOString()
      const json = JSON.stringify({ format, version: 1, exportedAt, progress: parseProgress(p) })
      const link = document.createElement('a')
      link.download = `slinging-script-kiddies-${exportedAt.slice(0, 10)}.json`
      link.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }))
      setTimeout(() => URL.revokeObjectURL(link.href), 30000)
      link.click()
      output.textContent = `Download requested. ${saveStatus()}`
    } catch {
      output.textContent = 'Could not export this save. Keep this window open.'
    }
  }
  upload.onclick = () => input.click()
  input.onchange = async () => {
    const file = input.files?.[0]
    input.value = ''
    if (!file) return
    upload.disabled = true
    let imported: Progress
    try {
      imported = await readBackup(file)
    } catch {
      output.textContent =
        'Invalid or unsupported save. Choose a JSON backup under 128 KB. Progress unchanged.'
      return
    } finally {
      upload.disabled = false
    }
    if (!root.contains(input)) return
    if (
      !window.confirm(
        `Replace current progress (${stars(p)} stars) and settings with this backup (${stars(imported)} stars) and reload?`,
      )
    ) {
      output.textContent = saveStatus()
      return
    }
    if (!save(imported)) {
      output.textContent = `Import failed. ${saveStatus()}`
      return
    }
    Object.assign(p, imported)
    window.location.reload()
  }
}
