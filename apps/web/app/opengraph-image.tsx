import { join } from 'node:path'
import { dataUrl, loadCardFonts } from '@/lib/og/assets'
import { OG_LAYOUT, renderCard } from '@/lib/og/card'

export const alt = 'Precept: policies that assign themselves, and explain why.'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

/** The social card: background from `bun run brand:assets`, text rendered here so it stays sharp. */
export default async function OpenGraphImage() {
  const assets = join(process.cwd(), 'assets')
  const [background, fonts] = await Promise.all([dataUrl(join(assets, 'og-background.jpg'), 'image/jpeg'), loadCardFonts(assets)])
  return renderCard(background, OG_LAYOUT, fonts)
}
