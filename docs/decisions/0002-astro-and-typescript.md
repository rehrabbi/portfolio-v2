# 0002 · Astro with TypeScript

- **Status** Accepted
- **Date** 2026-12-14

## Context

The first portfolio was one hand written HTML file loading GSAP and Lenis from public CDNs. It had no build step, which kept it simple, but the file grew large and every project lived inside the page markup.

This version shows more than twenty projects, reuses the same card and section patterns many times, and needs image optimisation to stay fast with that many screenshots. It must still ship plain, fast HTML and keep full control over hand written GSAP motion.

## Options considered

- **Plain HTML** like the first site: no tooling, but no components, no content model and no image pipeline.
- **Vite with TypeScript**, as used in the business systems portfolio: a light build, but components and content would need a UI framework on top.
- **Astro with TypeScript**: components without shipping a framework to the browser, typed content collections, built in image optimisation, static output.

## Decision

Use Astro with static output and TypeScript in strict mode. Projects and business systems are content collections with a typed schema, one file per entry. GSAP, ScrollTrigger and Lenis are installed as packages, not loaded from a CDN. Fonts are self hosted.

## Consequences

- Adding a project means adding one content file, never editing page code.
- The browser receives HTML, CSS and only the scripts a section needs.
- Contributors need Node 24 and pnpm to run the site locally.
