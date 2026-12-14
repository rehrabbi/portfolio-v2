# Changelog

All notable changes to this project are documented here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added

- A code portrait in the hero: a profile drawn as code characters that compile into place inside a large circle, with three small screenshots of real systems floating behind it
- Smooth scrolling that switches itself off for visitors who ask for reduced motion, with anchor jumps that stop below the future nav bar
- A small synthesized sound engine for hover and click cues, off until a visitor turns it on, with no audio files
- A sticky navigation bar with links to Work, How I work and Book a call, and a sound toggle that remembers the visitor's choice
- A push-down menu on phones that holds the Work and How I work links, with focus kept inside while it is open
- A single yellow wire that starts at the code portrait, runs down the left edge past a node at each section and ends at the Book a call button, drawing itself as you scroll and shown fully drawn for visitors who ask for reduced motion
- A hero with the name, the offer and one Book a call button, revealed on load for visitors who allow motion and visible at once for everyone else, with an empty slot reserved for the portrait

### Fixed

- Section links land just below the nav with smooth scroll on; stubs say what arrives; no stray yellow line on load

## [0.1.0] - 2026-12-14

### Added

- Repository foundation: README, contributing guide, licenses, security policy, issue and pull request templates, and decision records for Git Flow, Astro and the Onyx visual direction
- Astro with strict TypeScript, static output and a sitemap, with a placeholder home page hidden from search engines until launch
- Local guard rails: Biome for lint and format, commitlint for commit messages, and lefthook running both before each commit
- Vitest and Playwright with axe installed for the tests that arrive with the base layout
- Design tokens for the Onyx palette in CSS and TypeScript, with a unit test that fails if any text and background pairing drops below WCAG AA
- Base layout with self-hosted Archivo, Geist and JetBrains Mono, a static paper grain, a skip link, a visible yellow focus ring and a reduced motion override
- Placeholder home page in the new look, a custom 404 page and a favicon
- Browser tests for accessibility (axe), keyboard focus, phone width, reduced motion and JavaScript turned off
- Continuous integration on every pull request and on pushes to `develop` and `main`: type check, lint, unit tests and build (`quality`), browser and accessibility tests (`e2e`), a link check of the built site (`links`), and Lighthouse budgets for performance, accessibility, best practices and SEO (`lighthouse`)
- Deploys to Vercel from GitHub Actions: a preview for every pull request and push to `develop`, production from `main` at rabbyte-dev2.vercel.app

[Unreleased]: https://github.com/rehrabbi/portfolio-v2/compare/v0.1.0...develop
[0.1.0]: https://github.com/rehrabbi/portfolio-v2/releases/tag/v0.1.0
