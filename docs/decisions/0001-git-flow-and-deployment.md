# 0001 · Git Flow branching and Vercel deployment

- **Status** Accepted
- **Date** 2026-12-14

## Context

The repository is public and is part of the portfolio itself, so its history and process should read clearly to a reviewer. The site deploys to Vercel, which builds production from one branch and a preview for every other branch and pull request.

The first portfolio used `main` and `develop` with conventions only, because branch protection is not available on private repositories under the free plan. Its automatic branch deletion also removed `develop` after a release.

## Decision

Use Git Flow.

- `main` is production and only changes through a release or hotfix.
- `develop` integrates finished work and is the stable preview.
- Work branches (`feature/`, `fix/`, `docs/`, `chore/`, `design/`, `assets/`) start from `develop` and return through a squash-merged pull request.
- `release/x.y.z` branches prepare a release, merge into `main` with a merge commit, are tagged `vX.Y.Z`, and merge back into `develop`.
- `hotfix/*` branches start from `main` for urgent fixes and follow the same path back.

Both long lived branches are protected: pull request required, the CI checks `quality`, `e2e`, `links` and `lighthouse` must pass, the branch must be up to date, and force pushes and deletion are blocked, for administrators too. Required approvals are zero because there is one author. Automatic branch deletion stays off.

## Consequences

- The live site changes only on a deliberate release, so unfinished work cannot ship by accident.
- Every change is checked by CI and can be viewed in a real browser before it merges.
- `develop` reads as one line per change, `main` as one line per release.
- There is more ceremony than pushing to `main`. That is accepted in exchange for safe previews and a history worth showing.
