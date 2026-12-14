# rabbyte · Portfolio v2

![Status](https://img.shields.io/badge/status-in%20development-ffbc42?labelColor=0f110c)
![Astro](https://img.shields.io/badge/Astro-static-bb342f?logo=astro&logoColor=white&labelColor=0f110c)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3e78b2?logo=typescript&logoColor=white&labelColor=0f110c)
![Hosting](https://img.shields.io/badge/hosting-Vercel-e5eafa?logo=vercel&logoColor=white&labelColor=0f110c)
![Commits](https://img.shields.io/badge/commits-conventional-ffbc42?logo=conventionalcommits&logoColor=white&labelColor=0f110c)
![License](https://img.shields.io/badge/code-MIT-e5eafa?labelColor=0f110c)

Personal portfolio of **Jireh Rabbi R. Bernardo** (rabbyte), an AI automation and systems builder. I make the internal tools, dashboards, automations and client portals that small businesses run on, build them quickly with AI, and test them before they ship.

**Live site:** [rabbyte-dev2.vercel.app](https://rabbyte-dev2.vercel.app) (from the first release)

> **Status** In development. The site is being built in public, one milestone at a time. Progress lives on the [project board](https://github.com/users/rehrabbi/projects) and in the [changelog](CHANGELOG.md).

**Contents** [What the site does](#what-the-site-does) · [Design](#design) · [Technology](#technology) · [Repository layout](#repository-layout) · [Workflow](#workflow) · [Running locally](#running-locally) · [Roadmap](#roadmap) · [License](#license)

## What the site does

One long page, built to answer a visitor's questions in order.

| # | Section | The question it answers |
|---|---|---|
| 1 | Hero | Who is this? A huge name, a portrait drawn from code, and one line on what I do |
| 2 | What I build | What can he do for me? Three doors: tools and dashboards, automations and AI agents, websites and client portals |
| 3 | Story loops | Can he solve real problems? Three projects told as problem, the wall I hit, the fix and the result |
| 4 | Systems wall | What has he shipped? Every project in one grid, filtered by type |
| 5 | Where I've been | What is his background? School, independent security work, industry |
| 6 | How I work | What is it like to hire him? Brief, build with AI, test, ship |
| 7 | Let's talk | How do I reach him? Book a call, email, LinkedIn, CV |

Motion is driven by scroll, and short UI sounds play only after the visitor turns sound on. Everything still reads with reduced motion turned on, with only a keyboard, and on a small phone.

## Design

| | |
|---|---|
| Direction | Onyx base with a yellow lead, recorded in [ADR 0003](docs/decisions/0003-onyx-yellow-visual-direction.md) |
| Colour | Onyx `#0f110c`, lavender white `#e5eafa`, yellow `#ffbc42`, red `#bb342f`, blue `#3e78b2` |
| Type | Archivo (display), Geist (body), JetBrains Mono (labels and code) |
| Texture | A light paper grain over the whole page |
| Accessibility | Every text and background pairing passes WCAG AA, checked by a unit test |

## Technology

| Area | Choice |
|---|---|
| Framework | [Astro](https://astro.build) with static output, see [ADR 0002](docs/decisions/0002-astro-and-typescript.md) |
| Language | TypeScript, strict |
| Motion | GSAP with ScrollTrigger, Lenis for smooth scroll |
| Sound | Web Audio API, synthesized in the browser, no audio files |
| Content | Astro content collections, one typed file per project |
| Quality | Biome, commitlint, lefthook, Vitest, Playwright with axe, Lighthouse CI |
| Hosting | Vercel, deployed from GitHub Actions: production from `main`, a preview for every pull request ([ADR 0004](docs/decisions/0004-deploy-from-github-actions.md)) |

## Repository layout

```
.
├── .github/              CI workflows, issue and pull request templates, CODEOWNERS
├── docs/
│   └── decisions/        Architecture decision records
├── public/               Files served as they are (favicon, robots)
├── src/
│   ├── content/          Projects and business systems, one file each
│   ├── layouts/          Page shells
│   ├── pages/            Routes
│   ├── styles/           Tokens and global styles
│   └── theme/            Design tokens as typed constants
├── tests/                Unit tests
├── e2e/                  Browser and accessibility tests
├── CHANGELOG.md          Notable changes per release
├── CONTRIBUTING.md       Branching, commits, pull requests and releases
└── SECURITY.md           How to report a security problem
```

Some folders arrive with the milestones that need them.

## Workflow

The repository follows **Git Flow**. Nothing reaches `main` or `develop` without a pull request that passes CI.

| Branch | Role | Vercel |
|---|---|---|
| `main` | Released code only, tagged `vX.Y.Z` | Production |
| `develop` | Finished work waiting for the next release | Stable preview |
| `feature/*` `fix/*` `docs/*` `chore/*` `design/*` `assets/*` | One change each, cut from `develop` | Preview per pull request |
| `release/x.y.z` | Prepares a release, merged into `main` and back into `develop` | Preview |
| `hotfix/*` | Urgent fix cut from `main` | Preview |

Commits follow [Conventional Commits](https://www.conventionalcommits.org/) and versions follow [Semantic Versioning](https://semver.org/). The full process is in [CONTRIBUTING.md](CONTRIBUTING.md) and the reasoning in [ADR 0001](docs/decisions/0001-git-flow-and-deployment.md).

## Running locally

Requires Node 24 and pnpm.

```bash
pnpm install
pnpm dev
```

Then visit `http://localhost:4321`. Other scripts: `pnpm build`, `pnpm test`, `pnpm test:e2e`, `pnpm lint`, `pnpm typecheck`.

## Roadmap

| Milestone | Scope |
|---|---|
| v0.1 Foundation | Repository, tooling, CI, design tokens, base layout |
| v0.2 Hero and navigation | Name reveal, code portrait, navigation, sound system |
| v0.3 Doors and story loops | What I build, the three project stories |
| v0.4 Systems wall | Every project in one filterable grid |
| v0.5 Timeline, how I work, footer | The rest of the page |
| v0.6 Polish | Accessibility, performance and launch checklists |
| v1.0 Launch | Real contact details and CV, open to search engines |

## License

The **source code** is released under the [MIT License](LICENSE).

The **content** (writing, photographs, the portrait, project screenshots and other media) is not covered by MIT. It is © 2026 Jireh Rabbi R. Bernardo, all rights reserved. See [CONTENT-LICENSE.md](CONTENT-LICENSE.md).
