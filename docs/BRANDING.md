# Branding kit

## 1. Name

**Recommended: Precept.** A precept is a rule that guides action, which is exactly what the platform manages. It's short, easy to say, sounds like a real product, and reads well as a mark ("P", or stacked rules). A quick web search found no HR or policy product using it, but that isn't a trademark search.

| Name | Why it works | Watch out for |
|---|---|---|
| **Precept** | A rule that guides action; serious but modern | Nothing obvious found |
| **Mandate** | Strong, clear, "what applies to you" | Sounds a bit stern for employees |
| **Ruleway** | Says rules plus flow; easy to get | Less distinctive |
| **Whyline** | Leads with explainability, your strongest feature | An academic debugging tool already uses this name |
| **Tenet** | Short, principled | Used by an EV-lending company |
| **Allot** | Literally "assign" | A networking company uses it |

Everything below uses **Precept**. To switch names, find and replace "Precept" in this file before you use it.

## 2. Title, tagline and descriptions

| Field | Text |
|---|---|
| Product name | Precept |
| Tagline | Policies that assign themselves, and explain why. |
| Short description (151 chars, meta description) | Precept assigns HR policies to employees with readable rules, resolves any date deterministically, and explains every decision with a full audit trail. |
| One-liner (README subtitle) | Rule-based policy assignment for HR: who gets what, from when, and why. |
| Browser title format | `Page · Precept` (for example `Rules · Precept`) |
| Default browser title | `Precept · Policy assignment for HR` |
| Submission email subject | `Foresight take-home submission: Precept (Raj Jayavant)` |

**Page titles:**

| Route | `<title>` |
|---|---|
| `/employees` | Employees · Precept |
| `/employees/[id]` | {Name} · Policies · Precept |
| `/employees/[id]/edit` | Edit {Name} · Precept |
| `/employees/new` | Add employee · Precept |
| `/rules` | Rules · Precept |
| `/rules/[ruleKey]` | {Rule name} · Rules · Precept |
| `/rules/new` | New rule · Precept |
| `/groups` | Groups · Precept |
| `/groups/[id]` | {Group name} · Groups · Precept |
| `/activity` | Activity · Precept |
| `/activity/[changeId]` | Change details · Activity · Precept |
| `/settings/policies` | Policies and setup · Precept |

**README header:**

```md
# Precept

**Policies that assign themselves, and explain why.**

Rule-based policy assignment for HR: who gets what, from when, and why.
Built by Raj Jayavant for the Foresight engineering take-home.
```

## 3. Metadata (Next.js App Router)

`apps/web/app/layout.tsx`:

```tsx
import type { Metadata, Viewport } from 'next'

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'
const description =
  'Precept assigns HR policies to employees with readable rules, resolves any date deterministically, and explains every decision with a full audit trail.'

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: 'Precept · Policy assignment for HR', template: '%s · Precept' },
  description,
  applicationName: 'Precept',
  authors: [{ name: 'Raj Jayavant', url: 'https://raj.today' }],
  creator: 'Raj Jayavant',
  keywords: ['policy assignment', 'HR', 'rules engine', 'time off', 'payroll', 'compliance', 'audit trail'],
  category: 'business',
  robots: { index: false, follow: false }, // internal admin tool and take-home demo
  openGraph: {
    type: 'website',
    siteName: 'Precept',
    title: 'Precept · Policies that assign themselves, and explain why.',
    description,
    url: '/',
    images: [{ url: '/og.png', width: 1200, height: 630, alt: 'Precept: policies that assign themselves, and explain why.' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Precept · Policies that assign themselves, and explain why.',
    description,
    images: ['/og.png'],
  },
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: '32x32' },
      { url: '/icon.svg', type: 'image/svg+xml' },
    ],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180' }],
  },
  manifest: '/site.webmanifest',
}

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: dark)', color: '#07080a' },
    { media: '(prefers-color-scheme: light)', color: '#fcfcfc' },
  ],
  colorScheme: 'dark light',
  width: 'device-width',
  initialScale: 1,
}
```

Per page, export `generateMetadata` that returns only `{ title: '...' }`; the template adds "· Precept". For example, the employee page returns `` `${employee.name} · Policies` ``.

`apps/web/public/site.webmanifest`:

```json
{
  "name": "Precept",
  "short_name": "Precept",
  "description": "Policies that assign themselves, and explain why.",
  "start_url": "/employees",
  "display": "standalone",
  "background_color": "#07080a",
  "theme_color": "#07080a",
  "icons": [
    { "src": "/icon-192.png", "sizes": "192x192", "type": "image/png" },
    { "src": "/icon-512.png", "sizes": "512x512", "type": "image/png" },
    { "src": "/icon-maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable" }
  ]
}
```

**Files to produce (in `apps/web/public/`):**

| File | Size | Made from |
|---|---|---|
| `icon.svg` | vector | The logo mark, redrawn as SVG (best quality at every size) |
| `favicon.ico` | 16, 32, 48 | The favicon image, through realfavicongenerator.net or similar |
| `apple-touch-icon.png` | 180×180 | The app icon |
| `icon-192.png`, `icon-512.png` | 192, 512 | The app icon |
| `icon-maskable-512.png` | 512 | The app icon with the mark inside the central 80% |
| `og.png` | 1200×630 | The OG background with the text added on top (see below) |
| GitHub social preview | 1280×640 | The banner background with the text added on top |

## 4. Logo concept

**The mark:** three stacked, rounded horizontal bars inside a rounded-square tile. The **top bar is lit** with a grainy red-to-violet gradient and is slightly longer; the two bars below are dim graphite. It reads as "a list of rules where the top match wins", which is your engine's core idea. It also hints at a "P" silhouette, and it stays recognisable at 16px.

**Colors:** near-black `#07080a`, signal red `#ff6363`, electric blue `#55b3ff`, deep violet `#3f3cbb`, graphite `#2a2c30`.

**Originality:** the mark must not resemble any existing brand. In particular, avoid diagonal stripe patterns, which Raycast uses.

**Wordmark:** set "Precept" in Inter SemiBold with the ss03 stylistic set, letter spacing -0.02em. Do this in code or Figma, not in the image generator, because image models render lettering unreliably.

## 5. ChatGPT image prompts

General tips:
- Generate one asset per chat message.
- Ask for **no text** in every image. Add text yourself in code or Figma for sharp results.
- If an image comes out busy, reply "simpler, fewer elements, more negative space".

### 5.1 Logo mark (primary, dark background)

```
Design an original minimalist app logo mark, square 1024x1024, centered, flat vector style with subtle grain texture.

Concept: three horizontal rounded bars stacked vertically inside a rounded-square tile, like a short ordered list. The top bar is slightly longer and glows with a grainy gradient from signal red (#ff6363) to deep violet (#3f3cbb), with a soft neon bloom. The two lower bars are dim graphite (#2a2c30) with hairline highlights. The tile is near-black (#07080a) with a 1px subtle lighter border and very fine film grain.

Style: precise, geometric, calm, premium developer-tool aesthetic, generous padding, crisp edges, no 3D, no shadows except the soft glow of the top bar. No text, no letters, no other symbols. It must not resemble any existing brand logo and must not use diagonal stripes.
```

### 5.2 Logo mark (transparent, for light and dark use)

```
Same logo mark as before, but without the tile: just the three stacked rounded bars on a fully transparent background, 1024x1024. Top bar with the grainy red (#ff6363) to violet (#3f3cbb) gradient and soft glow; the two lower bars in medium graphite (#6b6f75) so they stay visible on both white and black backgrounds. Flat vector, crisp edges, no text.
```

### 5.3 App icon (macOS / iOS style)

```
Create an original app icon, 1024x1024, rounded-square (squircle) shape filling the canvas with standard icon margins. Background: near-black (#07080a) with a very subtle grainy gradient glow in deep violet (#3f3cbb) rising from the bottom left and a hint of electric blue (#55b3ff) at the top right, plus fine film grain.

Foreground: three stacked horizontal rounded bars, centered. The top bar is longer and lit with a grainy red (#ff6363) to violet gradient and a soft neon bloom. The lower two bars are dim graphite with a faint top highlight, like keycaps.

Mood: premium, quiet, modern developer tool. No text, no letters, no extra symbols, no diagonal stripes, not resembling any existing brand.
```

### 5.4 Favicon (must read at 16px)

```
Design an ultra-simple favicon, 512x512, transparent background. Three thick horizontal rounded bars stacked vertically with clear gaps between them, filling most of the canvas. Top bar solid signal red (#ff6363), slightly longer than the others. Lower two bars solid graphite (#6b6f75). Flat, no gradient, no glow, no texture, no text. It must stay readable when shrunk to 16x16 pixels.
```

For the best result, draw this one as a small SVG in code instead; three `<rect rx>` elements are enough. I can write the `icon.svg` for you.

### 5.5 Open Graph / social image background (text added afterwards)

```
Create a wide abstract background image, landscape 1536x1024. Near-black canvas (#07080a) with an atmospheric grainy gradient: a soft glowing blob of signal red (#ff6363) blending into deep violet (#3f3cbb) on the right third, with a faint electric blue (#55b3ff) haze at the top edge. Heavy fine film grain over everything, like a modern AI product hero.

On the right, a large, softly glowing version of an abstract mark: three stacked rounded horizontal bars, the top one lit with the red-violet gradient, the others dim graphite, slightly out of focus.

Keep the left half calm and dark with plenty of empty space for a headline to be added later. Keep everything important inside the central 1200x630 area. No text, no letters, no logos of real brands, no diagonal stripes.
```

Then crop it to 1200×630 and add in Figma or code: "Precept" (Inter SemiBold 72, `#f9f9f9`), the tagline (Inter 32, `#cecece`), and a small mono line "Built for the Foresight take-home" (JetBrains Mono 22, `#9c9c9d`), all on the left.

**Code option:** let Next.js render the text with `apps/web/app/opengraph-image.tsx` (`ImageResponse`), using the generated background as the image. The text then stays crisp and editable.

### 5.6 GitHub README banner / social preview background

```
Create a wide banner background, landscape 1536x1024, to be cropped to 1280x640. Near-black (#07080a) with a horizontal band of grainy gradient light across the lower third: deep violet (#3f3cbb) in the center fading to signal red (#ff6363) on the left and electric blue (#55b3ff) on the right, like light leaking under a door. Strong fine film grain. Above the band, mostly empty dark space for a title to be added later. Minimal, premium, calm. No text, no logos, no diagonal stripes.
```

### 5.7 Empty-state texture (optional, for in-app empty states)

```
Create a small square abstract texture, 1024x1024: near-black (#07080a) background with one soft grainy glow of deep violet (#3f3cbb) blending into a little signal red (#ff6363), off-center, heavy film grain, lots of dark negative space. Subtle and calm, meant to sit behind a short message. No text, no objects.
```

## 6. Accessibility notes for the images

- The OG and banner text must keep at least 4.5:1 contrast. Keep it over the dark left area, not over the glow.
- Every `<img>` of the logo in the app gets `alt="Precept"`. Decorative textures get `alt=""` and `aria-hidden`.
- The favicon and `icon.svg` should work on both light and dark browser tabs; the graphite lower bars (`#6b6f75`) were chosen for that.