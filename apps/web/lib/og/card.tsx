// The social card text block (Open Graph, Twitter, GitHub preview), rendered with next/og so the
// text stays sharp. Used by app/opengraph-image.tsx, app/twitter-image.tsx and scripts/brand-assets.ts.
import { ImageResponse } from 'next/og'

export const OG_TEXT = {
  title: 'Precept',
  tagline: 'Policies that assign themselves, and explain why.',
  footer: 'Built for the Foresight take-home',
} as const
export const OG_ALT = 'Precept: policies that assign themselves, and explain why.'

/** Where the text block sits; it must stay on the dark, empty side of the background. */
export interface CardLayout { width: number; height: number; left: number; top: number; textWidth: number }
export const OG_LAYOUT: CardLayout = { width: 1200, height: 630, left: 80, top: 196, textWidth: 520 }
export const BANNER_LAYOUT: CardLayout = { width: 1280, height: 640, left: 96, top: 72, textWidth: 640 }

export interface CardFonts { interRegular: ArrayBuffer; interSemiBold: ArrayBuffer; monoRegular: ArrayBuffer }

export function renderCard(background: string, layout: CardLayout, fonts: CardFonts): ImageResponse {
  const { width, height, left, top, textWidth } = layout
  return new ImageResponse(
    (
      <div style={{ width, height, display: 'flex', position: 'relative', backgroundColor: '#07080a' }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- next/og renders plain img */}
        <img src={background} width={width} height={height} alt="" style={{ position: 'absolute', top: 0, left: 0, width, height }} />
        <div style={{ position: 'absolute', left, top, width: textWidth, display: 'flex', flexDirection: 'column' }}>
          <div style={{ fontFamily: 'Inter', fontWeight: 600, fontSize: 72, lineHeight: 1.1, letterSpacing: '-0.02em', color: '#f9f9f9' }}>{OG_TEXT.title}</div>
          <div style={{ marginTop: 18, fontFamily: 'Inter', fontWeight: 400, fontSize: 32, lineHeight: 1.3, color: '#cecece' }}>{OG_TEXT.tagline}</div>
          <div style={{ marginTop: 30, fontFamily: 'JetBrains Mono', fontWeight: 400, fontSize: 22, lineHeight: 1.3, color: '#9c9c9d' }}>{OG_TEXT.footer}</div>
        </div>
      </div>
    ),
    {
      width, height,
      fonts: [
        { name: 'Inter', data: fonts.interRegular, weight: 400, style: 'normal' },
        { name: 'Inter', data: fonts.interSemiBold, weight: 600, style: 'normal' },
        { name: 'JetBrains Mono', data: fonts.monoRegular, weight: 400, style: 'normal' },
      ],
    },
  )
}
