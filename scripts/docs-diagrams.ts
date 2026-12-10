// Renders the Mermaid diagrams in docs/DESIGN.md with mermaid-cli: every block must render (a syntax
// check), and the first one, the architecture diagram, is saved as docs/architecture.svg for the README.
//   bun run docs:diagrams        validate all diagrams, write docs/architecture.svg
//   bun run docs:pdf             also print DESIGN.md to A4 (docs/.build/DESIGN.pdf) to check the page limit
// mermaid-cli's Puppeteer uses the installed Chrome (PUPPETEER_EXECUTABLE_PATH, else the default macOS path), so no
// browser is downloaded.
import { spawnSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const root = join(import.meta.dir, '..')
const docs = join(root, 'docs')
const build = join(docs, '.build')
const bin = (name: string) => join(root, 'node_modules', '.bin', name)
const MAC_CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'

const env = { ...process.env }
if (!env.PUPPETEER_EXECUTABLE_PATH && existsSync(MAC_CHROME)) env.PUPPETEER_EXECUTABLE_PATH = MAC_CHROME

function run(cmd: string, args: string[]) {
  const r = spawnSync(cmd, args, { cwd: root, env, stdio: 'inherit' })
  if (r.status !== 0) process.exit(r.status ?? 1)
}

rmSync(build, { recursive: true, force: true })
mkdirSync(build, { recursive: true })
const blocks = (readFileSync(join(docs, 'DESIGN.md'), 'utf8').match(/```mermaid\n/g) ?? []).length

// mermaid-cli renders each block to DESIGN-<n>.svg and writes a copy of the Markdown that links them.
const config = join(build, 'mermaid.json')
// Plain SVG text (no HTML labels), so the SVG also renders when shown as an <img> (README, GitHub).
writeFileSync(config, JSON.stringify({ theme: 'neutral', fontFamily: 'Inter, Helvetica, Arial, sans-serif', htmlLabels: false, flowchart: { htmlLabels: false } }))
run(bin('mmdc'), ['-i', join(docs, 'DESIGN.md'), '-o', join(build, 'DESIGN.md'), '-c', config, '-b', 'white', '-q'])
const svgs = readdirSync(build).filter((f) => /^DESIGN-\d+\.svg$/.test(f)).sort()
if (svgs.length !== blocks) {
  console.error(`Rendered ${svgs.length} of ${blocks} Mermaid diagrams.`)
  process.exit(1)
}
copyFileSync(join(build, 'DESIGN-1.svg'), join(docs, 'architecture.svg'))
console.log(`Rendered ${blocks} Mermaid diagrams; wrote docs/architecture.svg`)

if (process.argv.includes('--pdf')) {
  // md-to-pdf's own converter and stylesheet, printed by Chrome's headless --print-to-pdf with md-to-pdf's
  // default page (A4; margins 30mm 40mm 30mm 20mm). Its bundled Puppeteer can't drive current Chrome.
  const { marked } = await import('marked')
  const css = readFileSync(join(root, 'node_modules', 'md-to-pdf', 'markdown.css'), 'utf8')
  const page = '@page { size: A4; margin: 30mm 40mm 30mm 20mm; } img { max-width: 100%; }'
  const body = await marked.parse(readFileSync(join(build, 'DESIGN.md'), 'utf8'))
  writeFileSync(join(build, 'DESIGN.html'), `<!doctype html><meta charset="utf-8"><style>${css}\n${page}</style><body>${body}</body>`)
  const chrome = env.PUPPETEER_EXECUTABLE_PATH
  if (!chrome) { console.error('Set PUPPETEER_EXECUTABLE_PATH to a Chrome binary to print the PDF.'); process.exit(1) }
  run(chrome, ['--headless', '--disable-gpu', '--no-pdf-header-footer', `--print-to-pdf=${join(build, 'DESIGN.pdf')}`, `file://${join(build, 'DESIGN.html')}`])
  console.log('Wrote docs/.build/DESIGN.pdf')
}
