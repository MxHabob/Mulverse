# MULVERSE — Master Brand Identity System
**الهوية الأم لعلامة مالفيرس (MULVERSE للتقنية والابتكار)**

---

## 1. Design Philosophy: Nordic Dimensional Minimalism
MULVERSE's Master Identity fuses **Scandinavian / Swedish functional minimalism** with **cosmic depth and architectural precision**:
- **Clarity First:** Generous negative space, orthogonal hairline grids (`1px`), sharp architectural corners (`0px` structural radius), and disciplined typographic hierarchy.
- **Luminous Depth:** Deep void black (`#050507`) canvases paired with controlled atmospheric light—horizon glows, fine diffraction lines, and high-contrast focal signals—ensuring minimalism feels iconic, mysterious, and unforgettable.

---

## 2. Master Logo System (نظام الشعار الرئيسي)
- **Primary Mark:** The invariant `277 × 367` 4-lobe nexus mark (`mulverse-mark-original.svg`). Its geometry, proportions, and curves are **never** altered, stretched, or redrawn.
- **Color Variants:**
  - **Void White (`#FFFFFF`)** — Primary on dark backgrounds (`#050507`, `#111216`).
  - **Obsidian Black (`#050507`)** — Primary on light backgrounds (`#FAFAFA`, `#FFFFFF`).
  - **Singularity Cobalt (`#3857FF`)** — Special digital/interactive focal states.
- **Lockups:**
  - `mulverse-lockup-horizontal.svg`: Mark + `MULVERSE` wordmark (tracking `+0.18em`, bold geometric sans).
  - `mulverse-lockup-bilingual.svg`: Mark + `MULVERSE` + `مالفيرس` balanced on a shared architectural baseline.
  - `mulverse-lockup-stacked.svg`: Centered Mark above `MULVERSE` for square/vertical placements.
  - `mulverse-lockup-legal.svg`: `MULVERSE للتقنية والابتكار` / `MULVERSE Technology & Innovation`.
- **Clear Space (`X` Rule):** Minimum clear space around the Mark on all sides equals **`0.25 × H`** (where `H` is the Mark height, or roughly the width of one outer lobe).
- **Minimum Sizes:**
  - Mark only: `20px` digital / `8mm` print.
  - Horizontal lockup: `110px` width digital / `32mm` print.
- **Logo Misuse (Prohibited):** Do not stretch/skew, rotate, add unapproved drop shadows, place on low-contrast busy imagery without a scrim, or replace the Mark's silhouette.

---

## 3. Master Color System (60-30-10 Architecture)

Edit the color `$value` fields in `brand/tokens/mulverse.tokens.json`, then run `bun run colors` from `packages/identity`. Run `bun run test` there to check color conversions, generated files and contrast.

### 60% Primary Space / Neutral Canvas
| Color Name | HEX | RGB | HSL | OKLCH | Role |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Void Black** | `#050507` | `rgb(5, 5, 7)` | `hsl(240, 17%, 2%)` | `oklch(0.11633 0.00616 285.40299)` | Primary dark canvas & cosmic space |
| **Nordic Paper** | `#FAFAFA` | `rgb(250, 250, 250)` | `hsl(0, 0%, 98%)` | `oklch(0.9851 0 0)` | Primary light canvas & print background |

### 30% Supporting Structure & Neutrals
| Color Name | HEX | RGB | HSL | OKLCH | Role |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Obsidian Slate** | `#111216` | `rgb(17, 18, 22)` | `hsl(228, 13%, 8%)` | `oklch(0.18292 0.00832 274.43043)` | Elevated dark cards & surfaces |
| **Graphite Grid** | `#23252D` | `rgb(35, 37, 45)` | `hsl(228, 13%, 16%)` | `oklch(0.26587 0.01518 274.25919)` | 1px structural hairlines & borders |
| **Mist Ash** | `#8C909C` | `rgb(140, 144, 156)` | `hsl(225, 7%, 58%)` | `oklch(0.65395 0.01837 271.12794)` | Secondary labels, captions, telemetry |
| **Frost Stone** | `#E6E8EC` | `rgb(230, 232, 236)` | `hsl(220, 14%, 91%)` | `oklch(0.93061 0.00581 264.53141)` | Light-mode borders & surface dividers |

### 10% Focal Signals & Atmospheric Accents
| Color Name | HEX | RGB | HSL | OKLCH | Role |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Singularity Cobalt** | `#3857FF` | `rgb(56, 87, 255)` | `hsl(231, 100%, 61%)` | `oklch(0.54857 0.24908 268.16659)` | Primary brand accent, focus rings, CTAs |
| **Horizon Ember** | `#FF4D2D` | `rgb(255, 77, 45)` | `hsl(9, 100%, 59%)` | `oklch(0.66954 0.21917 32.48138)` | Atmospheric horizon glow & high-priority alerts |
| **Nebula Violet** | `#A855F7` | `rgb(168, 85, 247)` | `hsl(271, 91%, 65%)` | `oklch(0.62685 0.23254 303.90043)` | Multiverse portal & AI intelligence highlights |

### Semantic Colors
| State | Name | HEX | RGB | HSL | OKLCH |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Success** | Verified Emerald | `#10B981` | `rgb(16, 185, 129)` | `hsl(160, 84%, 39%)` | `oklch(0.69587 0.14907 162.47961)` |
| **Warning** | Caution Amber | `#F59E0B` | `rgb(245, 158, 11)` | `hsl(38, 92%, 50%)` | `oklch(0.76859 0.16466 70.08039)` |
| **Error** | Critical Crimson | `#EF4444` | `rgb(239, 68, 68)` | `hsl(0, 84%, 60%)` | `oklch(0.63683 0.20785 25.33132)` |
| **Info** | Telemetry Cyan | `#06B6D4` | `rgb(6, 182, 212)` | `hsl(189, 94%, 43%)` | `oklch(0.71484 0.12574 215.22091)` |

### Contrast & Accessibility
- `#FFFFFF` on `#050507`: **20.36:1** (WCAG AAA)
- `#050507` on `#FAFAFA`: **19.51:1** (WCAG AAA)
- `#8C909C` on `#050507`: **6.39:1** (WCAG AA)
- `#FFFFFF` on `#3857FF`: **5.28:1** (WCAG AA)

---

## 4. Bilingual Typography System (النظام الطباعي)
- **English Display & UI:** **Inter Variable** (SIL Open Font License 1.1 — commercial & embedding safe; already bundled via `@fontsource-variable/inter`).
  - Display tracking: `-0.035em` (tight architectural feel); Wordmark tracking: `+0.18em` (uppercase).
  - Tabular numerals (`font-variant-numeric: tabular-nums`) mandatory for metrics, indices, and telemetry.
- **Arabic Display & Body:** **IBM Plex Sans Arabic** (SIL OFL 1.1 — clean geometric-humanist construction that pairs harmoniously with Inter's x-height and stroke contrast).
  - Line height: `1.45`–`1.65` for body copy (slightly taller than Latin `1.5` to accommodate Arabic ascenders/descenders cleanly).
- **Technical & Code:** **JetBrains Mono** (SIL OFL 1.1) for universe codes (`MV-U01`), coordinates, and developer documentation.

| Scale Token | Size (rem / px) | Line Height | Weight | Usage |
| :--- | :--- | :--- | :--- | :--- |
| `--type-display-xl` | `4.5rem / 72px` | `1.02` | `600` | Hero statements |
| `--type-display-lg` | `3.0rem / 48px` | `1.08` | `600` | Section titles |
| `--type-h1` | `2.25rem / 36px` | `1.15` | `600` | Page headings |
| `--type-h2` | `1.5rem / 24px` | `1.25` | `500` | Subheadings |
| `--type-body-lg` | `1.125rem / 18px` | `1.55` | `400` | Lead paragraphs |
| `--type-body` | `1.0rem / 16px` | `1.55` | `400` | Standard body |
| `--type-caption` | `0.75rem / 12px` | `1.40` | `500` | Grid labels, metadata |

---

## 5. Visual Elements, Grid, Iconography & Light
- **Architectural Grid:** 12-column desktop / 4-column mobile, `1px` hairline structural dividers (`#23252D` dark / `#E6E8EC` light), vertical coordinate hairlines inspired by aerospace telemetry.
- **Geometry & Radii:** `0px` default structural radius (sharp Scandinavian precision); `9999px` reserved strictly for status dots or circular portal indicators.
- **Light & Atmospheric Effects:**
  - *Horizon Glow:* Subtle radial/elliptical luminance (`#FF4D2D` or `#3857FF`) emerging behind dark planetary/architectural silhouettes.
  - *Diffraction Spikes:* Ultra-thin `0.5px`–`1px` axial light flares used sparingly at portal focal points.
- **Iconography:** `24×24px` grid, `1.5px` uniform stroke, square/miter linecaps (`stroke-linecap="square"`), `0px` corner rounding on structural icons.

---

## 6. Motion Identity (الهوية الحركية)
- **Master Character:** *Calibrated Momentum* — swift, decisive acceleration into a long, poised deceleration (no bouncy overshoot in the Master Brand).
- **Primary Easing:** `cubic-bezier(0.16, 1, 0.3, 1)` (*Exponential Out*).
- **Exit Easing:** `cubic-bezier(0.7, 0, 0.84, 0)`.
- **Durations:**
  - Micro-interaction (hover/focus): `120ms`
  - UI Component (modal/drawer): `240ms`
  - Spatial / Portal Transition: `640ms`
- **Accessibility:** Full respect for `prefers-reduced-motion: reduce` (collapses transforms to instant opacity crossfades `0.01ms`–`120ms`).
