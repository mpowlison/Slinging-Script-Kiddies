import { readFileSync, writeFileSync } from 'node:fs'
import { basename } from 'node:path'

// Bundle the same production build for double-click play, without a local server.
const text = (path) => readFileSync(path, 'utf8')
const asset = (path, mime) => `data:${mime};base64,${readFileSync('dist/' + path).toString('base64')}`
const licenses = ['matter-js', '@fontsource/rubik', '@fontsource/lilita-one']
  .map((pkg) => `${pkg}\n${text(`node_modules/${pkg}/LICENSE`)}`)
  .join('\n\n')
const notice = `Slinging Script Kiddies
${text('LICENSE').trimEnd()}

Third-Party Software Licenses

${licenses}`
writeFileSync('dist/NOTICE.txt', notice)
let html = text('dist/index.html')
  .replace(/<link[^>]+href="[./]*assets\/([^"/]+\.css)"[^>]*>/g, (_, file) => {
    const css = text('dist/assets/' + file).replace(
      /url\(["']?([^"')]+\.(woff2?))["']?\)/g,
      (_, path, type) => `url("${asset('assets/' + basename(path), 'font/' + type)}")`,
    )
    return `<style>${css}</style>`
  })
  .replace(
    /<script[^>]+src="[./]*assets\/([^"/]+\.js)"[^>]*><\/script>/g,
    (_, file) =>
      `<script type="module">${text('dist/assets/' + file).replace(/<\/script/gi, '<\\/script')}</script>`,
  )
  .replace(/\.?\/(dave|logo|icon)\.svg/g, (_, name) => asset(name + '.svg', 'image/svg+xml'))
if (!html.includes('<style>') || !html.includes('<script type="module">') || html.includes('assets/'))
  throw Error('Unexpected Vite assets; check offline bundle')
html += `\n<!--\n${notice.replaceAll('--', '- -')}\n-->\n`
writeFileSync('dist/Slinging-Script-Kiddies.html', html)
console.log('Offline game: dist/Slinging-Script-Kiddies.html')
