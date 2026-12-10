// `bun run brand:assets`: builds the web icons and social images from design/brand/source.
// Dev only (sharp, png-to-ico). Outputs are committed; rerun after changing a source image.
import { mkdir, stat, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import pngToIco from 'png-to-ico'
import sharp from 'sharp'
import { loadCardFonts } from '../apps/web/lib/og/assets'
import { BANNER_LAYOUT, OG_LAYOUT, renderCard, type CardLayout } from '../apps/web/lib/og/card'

const ROOT = join(import.meta.dir, '..')
const SRC = join(ROOT, 'design/brand/source')
const PUBLIC = join(ROOT, 'apps/web/public')
const ASSETS = join(ROOT, 'apps/web/assets')
const BG = '#07080a'
const src = (name: string) => join(SRC, `${name}.png`)
const SOURCES = {
  tile: src('Neon Gradient List Icon'), // logo mark on a dark tile (kept as a design source)
  mark: src('Three Stacked Gradient and Gray Pills'), // logo mark, transparent
  appIcon: src('Neon Gradient Menu Icon'), // app icon (squircle)
  flatBars: src('Coral and Gray Rounded Bars'), // flat version of the mark; kept as a source, not used
  og: src('Neon Gradient Menu Glow'), // Open Graph background, empty left side
  banner: src('Neon Horizon in the Dark'), // GitHub social preview / README banner, empty top left
}

const written: { path: string; bytes: number }[] = []
async function save(path: string, data: Buffer | Uint8Array) {
  await mkdir(dirname(path), { recursive: true })
  await writeFile(path, data)
  written.push({ path: path.replace(`${ROOT}/`, ''), bytes: (await stat(path)).size })
}
const png = (img: sharp.Sharp, palette = false) => img.png({ compressionLevel: 9, effort: 10, palette, quality: 90, dither: 0.6 }).toBuffer()

/** Square canvas with the trimmed artwork centred, `inner` = share of the side the artwork may use. */
async function squared(input: Buffer, size: number, inner: number, background = { r: 0, g: 0, b: 0, alpha: 0 }) {
  const trimmed = await sharp(input).trim({ threshold: 1 }).toBuffer()
  const box = Math.round(size * inner)
  const fitted = await sharp(trimmed).resize(box, box, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 }, kernel: 'lanczos3' }).toBuffer()
  return sharp({ create: { width: size, height: size, channels: 4, background } }).composite([{ input: fitted, gravity: 'center' }])
}

/**
 * The transparent mark has a faint, almost invisible haze around it (alpha mostly under 32) that
 * shows as a smudge on light backgrounds. Keep the bars and the glow near them; clear the rest.
 */
async function cleanMark(path: string): Promise<Buffer> {
  const { data, info } = await sharp(path).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  const { width, height } = info
  const solid = Buffer.alloc(width * height)
  for (let i = 0; i < solid.length; i++) solid[i] = data[i * 4 + 3]! >= 160 ? 255 : 0
  const near = await sharp(solid, { raw: { width, height, channels: 1 } }).blur(36).extractChannel(0).raw().toBuffer()
  for (let i = 0; i < solid.length; i++) {
    const keep = Math.min(1, (near[i]! * 4) / 255)
    const a = Math.round(data[i * 4 + 3]! * keep)
    data[i * 4 + 3] = a < 3 ? 0 : a
  }
  return sharp(data, { raw: { width, height, channels: 4 } }).png().toBuffer()
}

// ── Contrast check: text must keep 4.5:1 against the brightest background behind it ─────────────
const linear = (c: number) => { const s = c / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4 }
const luminance = (r: number, g: number, b: number) => 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b)
const DIMMEST_TEXT = luminance(0x9c, 0x9c, 0x9d) // the mono footer line

async function checkContrast(label: string, background: Buffer, layout: CardLayout, blockHeight: number) {
  // Slightly blurred, so single grain pixels don't count as the background behind a glyph.
  const { data, info } = await sharp(background).removeAlpha().blur(1.5).raw().toBuffer({ resolveWithObject: true })
  let max = 0
  const x0 = layout.left - 8, x1 = layout.left + layout.textWidth + 8, y0 = layout.top - 8, y1 = layout.top + blockHeight + 8
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const i = (y * info.width + x) * 3
    max = Math.max(max, luminance(data[i]!, data[i + 1]!, data[i + 2]!))
  }
  const ratio = (DIMMEST_TEXT + 0.05) / (max + 0.05)
  console.log(`  ${label}: dimmest text vs brightest background behind it = ${ratio.toFixed(2)}:1`)
  if (ratio < 4.5) throw new Error(`${label}: text contrast ${ratio.toFixed(2)}:1 is under 4.5:1; move the text or crop differently`)
}
const TEXT_BLOCK_HEIGHT = 250 // title + two tagline lines + footer, with margins (see lib/og/card.tsx)

// ── Icons ────────────────────────────────────────────────────────────────────────────────────────
console.log('Icons')

const appIcon = await sharp(SOURCES.appIcon).toBuffer()
await save(join(PUBLIC, 'apple-touch-icon.png'), await png(sharp(appIcon).resize(180, 180, { kernel: 'lanczos3' })))
await save(join(PUBLIC, 'icon-192.png'), await png(sharp(appIcon).resize(192, 192, { kernel: 'lanczos3' })))
await save(join(PUBLIC, 'icon-512.png'), await png(sharp(appIcon).resize(512, 512, { kernel: 'lanczos3' }), true))
// Maskable: the whole icon scaled into the central 80% (the safe zone) on the brand background.
const maskable = await sharp(appIcon).resize(410, 410, { kernel: 'lanczos3' }).toBuffer()
await save(join(PUBLIC, 'icon-maskable-512.png'), await png(sharp({ create: { width: 512, height: 512, channels: 4, background: BG } }).composite([{ input: maskable, gravity: 'center' }]), true))

const mark = await cleanMark(SOURCES.mark)
const mark512 = await png(await squared(mark, 512, 0.9))
await save(join(PUBLIC, 'brand/mark.png'), await png(sharp(mark512), true))
await save(join(PUBLIC, 'brand/mark-256.png'), await png(sharp(mark512).resize(256, 256, { kernel: 'lanczos3' }), true))
// The favicon is the same mark as the sidebar logo (public/icon.svg is its hand-drawn small-size twin).
const faviconSquare = await png(await squared(mark, 256, 0.96))
const icoSizes = await Promise.all([16, 32, 48].map((s) => sharp(faviconSquare).resize(s, s, { kernel: 'lanczos3' }).png().toBuffer()))
await save(join(PUBLIC, 'favicon.ico'), await pngToIco(icoSizes))
await save(join(ROOT, 'design/brand/mark-tile-512.png'), await png(sharp(SOURCES.tile).resize(512, 512, { kernel: 'lanczos3' }), true))

// ── Social images ────────────────────────────────────────────────────────────────────────────────
console.log('Social images')
const fonts = await loadCardFonts(ASSETS)

// Open Graph background: centred 1200×630 crop (the brief keeps everything important there).
const ogBackground = await sharp(SOURCES.og).extract({ left: 168, top: 197, width: 1200, height: 630 }).jpeg({ quality: 82, mozjpeg: true }).toBuffer()
await checkContrast('Open Graph', ogBackground, OG_LAYOUT, TEXT_BLOCK_HEIGHT)
await save(join(ASSETS, 'og-background.jpg'), ogBackground)

// GitHub social preview: 1280×640 with the light band near the bottom and the text above it.
const bannerBackground = await sharp(SOURCES.banner).extract({ left: 128, top: 288, width: 1280, height: 640 }).png().toBuffer()
await checkContrast('Social preview', bannerBackground, BANNER_LAYOUT, TEXT_BLOCK_HEIGHT)
const banner = Buffer.from(await renderCard(`data:image/png;base64,${bannerBackground.toString('base64')}`, BANNER_LAYOUT, fonts).arrayBuffer())
await save(join(ROOT, 'docs/social-preview.png'), await png(sharp(banner), true))

console.log('\nWritten:')
for (const w of written) console.log(`  ${(w.bytes / 1024).toFixed(1).padStart(7)} KB  ${w.path}`)
const tooBig = written.filter((w) => w.path.startsWith('apps/web/public') && w.bytes > 300 * 1024)
if (tooBig.length) throw new Error(`Over 300 KB: ${tooBig.map((w) => w.path).join(', ')}`)
