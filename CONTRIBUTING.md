# Contributing

This is a personal project, so this guide mostly describes how work moves through the repository. Following it keeps the history readable and every deploy traceable.

## Branch model (Git Flow)

```
main       ●──────────────────●─────────●──────────    production
            \                / \       / \
release/*    \          ●───●   \     /   \            release prep
              \        /         \   /     \
develop        ●──●──●●──●────────●─●───●───●──────    stable preview
                \   /  \   /         \     /
feature/*        ●─●    ●─●           \   /            preview per PR
                                       ●─●  hotfix/*   urgent fix from main
```

| Branch | Cut from | Merges into | How |
|---|---|---|---|
| `main` | | | Never committed to directly |
| `develop` | `main` | | Never committed to directly |
| `feature/*` `fix/*` `docs/*` `chore/*` `design/*` `assets/*` | `develop` | `develop` | Squash and merge |
| `release/x.y.z` | `develop` | `main`, then back into `develop` | Merge commit |
| `hotfix/*` | `main` | `main`, then back into `develop` | Merge commit |

Both `main` and `develop` are protected: changes arrive only through pull requests, every CI check must pass, and the branch must be up to date with its base.

### Naming work branches

| Prefix | Use for | Example |
|---|---|---|
| `feature/` | New sections, components, animations, sounds | `feature/hero-name-reveal` |
| `fix/` | Something that behaves incorrectly | `fix/mobile-menu-focus` |
| `design/` | Prototypes, mockups and design notes | `design/door-interaction` |
| `docs/` | Documentation only | `docs/adr-sound-system` |
| `chore/` | Tooling, dependencies, configuration | `chore/lighthouse-budgets` |
| `assets/` | Screenshots, recordings and other media | `assets/systems-wall-shots` |

Lowercase words separated by hyphens. One concern per branch.

## Commit messages

Commits follow [Conventional Commits](https://www.conventionalcommits.org/). A commit-msg hook rejects anything else.

```
<type>(<optional scope>): <short summary in the imperative>

<optional body explaining why>
```

Types: `feat`, `fix`, `design`, `docs`, `style`, `refactor`, `perf`, `test`, `chore`, `assets`, `ci`, `build`, `revert`.

```
feat(hero): reveal the name line by line on load
perf(images): serve screenshots as AVIF with a WebP fallback
docs: record the sound system decision
```

## Pull requests

1. Open or pick an issue on the project board and move it to **In progress**.
2. Branch from an up to date `develop`.
3. Push and open a pull request into `develop`. The `deploy` workflow adds a preview link ("View deployment").
4. Fill in the template, including how the change was checked on a phone, with reduced motion and with the keyboard.
5. Wait for CI to pass: `quality`, `e2e`, `links`, `lighthouse`.
6. **Squash and merge**, so each pull request lands as one commit.
7. Delete the work branch. Automatic branch deletion is off on purpose, so `develop` and `main` can never be removed by a merge.

## Releases

1. Cut `release/x.y.z` from `develop`.
2. Move the entries under **Unreleased** in [CHANGELOG.md](CHANGELOG.md) into the new version and bump `version` in `package.json`.
3. Open a pull request titled `release: vX.Y.Z` into `main` and merge it with a **merge commit**.
4. Tag the merge commit `vX.Y.Z` and publish a GitHub release with the same notes.
5. Merge `main` back into `develop` through a pull request.

Versions follow [Semantic Versioning](https://semver.org/). The site stays on `0.x` until launch, which is `1.0.0`.

## Hotfixes

For something broken on the live site that cannot wait for the next release: cut `hotfix/<name>` from `main`, fix it, bump the patch version, merge into `main` with a merge commit, tag it, then merge `main` back into `develop`.

## Quality bar

A change is ready when

- CI passes with no warnings
- it works at 375 px, 768 px and desktop widths with no sideways scroll
- it respects `prefers-reduced-motion`
- every interactive element can be reached by keyboard and shows focus
- sound never plays before the visitor turns it on
- images are compressed and sized for their slot
- no secret, `.env` file, real client data or build output is in the diff

## Decisions

Choices that shape the project are written down as architecture decision records in [`docs/decisions`](docs/decisions). Add a new record instead of editing an accepted one; mark the old one as superseded.
