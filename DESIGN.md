# AutoStudy AI — Design system

Direction: **a car's digital instrument cluster applied to studying.** Dark steel surfaces, one electric-blue action color, sport-orange used only like a needle or warning light: to mark the one thing that matters right now. Numbers read like gauges (monospace, tabular). Calm and technical, not neon, not a car showroom.

Not based on reference sites (UXKIN not connected). Source: the project brief's palette and font.

## Color

Every color has one role. Pages use the CSS variable names in `css/tokens.css`, never raw hex.

| Token | Light | Dark | Role |
|---|---|---|---|
| `--bg` | #F1F5F9 | #0B1220 | Page background |
| `--surface` | #FFFFFF | #111A2C | Cards, panels, nav |
| `--surface-2` | #E2E8F0 | #1E293B | Insets, gauge tracks, table header, code |
| `--border` | #CBD5E1 | #2A3850 | Dividers, input borders |
| `--text` | #0B1220 | #F1F5F9 | Body and headings |
| `--text-muted` | #475569 | #94A3B8 | Secondary text, labels (≥ 4.5:1 on bg) |
| `--primary` | #2563EB | #2563EB | Primary buttons, active nav, focus ring, chart main series |
| `--primary-hover` | #1D4ED8 | #3B82F6 | Primary button hover |
| `--link` | #1D4ED8 | #60A5FA | Text links (blue #2563EB is under 4.5:1 on dark bg, so links lighten) |
| `--on-primary` | #FFFFFF | #FFFFFF | Text on primary (5.2:1) |
| `--accent` | #F97316 | #F97316 | Gauge needle, "now / due" markers, one highlight per screen. Fills and icons only |
| `--accent-text` | #C2410C | #FB923C | Orange used as text (≥ 4.5:1) |
| `--on-accent` | #0B1220 | #0B1220 | Text on an orange fill |
| `--success` | #15803D | #4ADE80 | Done, correct answer |
| `--warning` | #B45309 | #FBBF24 | Due soon, "needs config" |
| `--danger` | #B91C1C | #F87171 | Overdue, wrong answer, delete |

Rules: no gradients on text, no purple, no glow. At most one orange element in view at a time. Status colors always come with a word or icon, never color alone.

## Typography

- **Be Vietnam Pro** (400, 500, 600, 700): all text. Built for Vietnamese diacritics.
- **JetBrains Mono** (500): numeric readouts only (gauges, timers, scores, stats), with `font-variant-numeric: tabular-nums`.

| Token | Size / line height | Use |
|---|---|---|
| `--fs-xs` | 12 / 16 | Gauge unit labels, badges |
| `--fs-sm` | 14 / 20 | Labels, captions, table cells |
| `--fs-base` | 16 / 26 | Body |
| `--fs-md` | 18 / 28 | Lead paragraphs |
| `--fs-lg` | 22 / 30 | Card titles, h3 |
| `--fs-xl` | 28 / 36 | Section headings, h2 |
| `--fs-2xl` | 40 / 48 | Page title |
| `--fs-3xl` | 52 / 58 | Hero title (desktop only; 36 on phone) |

Headings 700, letter-spacing −0.02em. Body max width 68ch. Small uppercase eyebrow labels (12px, 600, +0.08em) mark sections, like labels under a dial.

## Spacing and layout

4px base: 4, 8, 12, 16, 24, 32, 48, 64, 96 (`--s-1` … `--s-9`).
Content width 1180px; side gutter 16px phone, 24px tablet, 32px desktop. Section spacing 64px phone, 96px desktop.
Layouts are left-aligned by default; centered text only for short closing calls to action.

## Shape and depth

Radius: `--r-sm` 6px (inputs, badges), `--r-md` 10px (buttons), `--r-lg` 14px (cards, panels).
Shadows: `--shadow-1` for cards (soft, low), `--shadow-2` for popovers and the hero instrument panel. In dark mode shadows are nearly invisible, so cards rely on `--border`.

## Components

- **Button primary**: `--primary` fill, white text, 44px tall, `--r-md`. Hover `--primary-hover`. Focus: 3px `--primary` ring offset 2px. Disabled: 45% opacity, no pointer.
- **Button secondary**: transparent, 1px `--border`, `--text`. Hover `--surface-2`.
- **Button quiet**: text only, `--link`, underline on hover.
- **Accent button** (max one per page, the AI tutor CTA): `--accent` fill, `--on-accent` text.
- **Link**: `--link`, underline offset 3px.
- **Input**: `--surface`, 1px `--border`, `--r-sm`, 44px tall; focus border `--primary` + ring; error border `--danger` with message below.
- **Card**: `--surface`, 1px `--border`, `--r-lg`, `--shadow-1`, 24px padding.
- **Gauge**: 240° arc, track `--surface-2`, value arc `--primary`, needle/tick at current value `--accent`, number in JetBrains Mono.
- **Fuel bar**: segmented bar (10 segments), filled `--primary`, last filled segment `--accent` when under 20%.
- **Status badge**: `--r-sm`, 12px 600, tinted background (status color at 12%) + status-colored text + icon.
- **Nav**: sticky top bar, `--surface` with bottom border; collapses to a menu button under 900px.
- **Footer**: `--surface-2` band, muted text, links in `--link`.

## Imagery and icons

- Icons: **Lucide**, 20px, 1.75 stroke, `currentColor`. No emoji as icons.
- Illustrations: hand-drawn inline SVG in the token colors (instrument cluster, engine/drivetrain line art, sensor diagrams). No stock photos of cars, no brand logos of carmakers. Third-party tool logos only as plain text names unless permission is confirmed.
- Motion: 150–250ms ease-out on hover/focus; gauge needles animate once on load. Respect `prefers-reduced-motion`.
