// Reads the OG background and fonts from apps/web/assets (not public: they are build inputs).
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { CardFonts } from './card'

const buffer = async (path: string) => { const b = await readFile(path); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer }

export async function loadCardFonts(assetsDir: string): Promise<CardFonts> {
  const font = (f: string) => buffer(join(assetsDir, 'fonts', f))
  const [interRegular, interSemiBold, monoRegular] = await Promise.all([
    font('inter-latin-400-normal.woff'), font('inter-latin-600-normal.woff'), font('jetbrains-mono-latin-400-normal.woff'),
  ])
  return { interRegular, interSemiBold, monoRegular }
}

export async function dataUrl(path: string, mime: string): Promise<string> {
  return `data:${mime};base64,${(await readFile(path)).toString('base64')}`
}
