# 0003 · Onyx base with a yellow lead

- **Status** Accepted
- **Date** 2026-12-14

## Context

The first portfolio was pure black and white. This version should feel bold, confident and full of energy without being bright or neon. Several palettes were compared, including muted and pastel sets. The owner chose a five colour palette and asked for onyx as the base.

## Decision

| Token | Hex | Job |
|---|---|---|
| `--onyx` | `#0f110c` | Page base, about 60 percent of the screen |
| `--band` | `#141b25` | Blue tinted section bands |
| `--surface` | `#1c2533` | Cards and the portrait background |
| `--text` | `#e5eafa` | Headings and body, lavender white instead of pure white |
| `--text-soft` | `#9aa6bd` | Descriptions, navigation, captions |
| `--yellow` | `#ffbc42` | Primary buttons, the dot after the name, highlights, with onyx text |
| `--red` | `#bb342f` | Small tags and status chips, with white text |
| `--blue` | `#3e78b2` | The solid "Let's talk" footer block, with white text |

Rules

- Yellow appears on one or two things per screen at most.
- Red stays on small tags.
- Blue is mostly a tint, plus the one solid footer block.
- Every text and background pairing passes WCAG AA, enforced by a unit test.
- A light static paper grain sits over the page without lowering contrast.

Type: **Archivo** (variable, heavy weights) for the name and section titles, **Geist** for body text at 16 px or larger, **JetBrains Mono** for labels, tags and the code portrait. All self hosted.

The hero sets the name huge in heavy type with the code portrait as a large circle running off the right edge.

## Consequences

- One accent carries the energy, so the page stays bold without turning loud.
- Any new colour pairing must be added to the contrast test before it is used.
- This replaces the pure black and white direction of the first portfolio.
