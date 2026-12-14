# 0004 · Deploy to Vercel from GitHub Actions

- **Status** Accepted
- **Date** 2026-12-14

## Context

[ADR 0001](0001-git-flow-and-deployment.md) chose Vercel, with production built from `main` and a preview for every other branch and pull request. Vercel's usual way to do that is its Git integration, which deploys when GitHub reports a push.

The owner's GitHub account can be linked to only one Vercel account, and it is linked to a different Vercel account that runs client work. Vercel refuses Git-triggered deploys into this project's team because the commit author has no linked access there. Moving the link would stop the client work deploying instead.

## Options considered

- **Move the GitHub link** to this project's Vercel account: normal Git deploys here, broken ones for the client work.
- **Deploy by hand at each release** through the Vercel API: no previews for pull requests.
- **Deploy from GitHub Actions** with the Vercel CLI and a token scoped to this project's team: previews and production keep working, and nothing changes on the client side.

## Decision

A `deploy` workflow builds with the Vercel CLI and deploys the prebuilt output. Pull requests and pushes to `develop` deploy a preview; pushes to `main` deploy production at rabbyte-dev2.vercel.app. The project and team IDs are repository variables and the token is a repository secret. The Vercel project has no Git connection.

## Consequences

- Each pull request shows a "View deployment" link from the `preview` environment.
- Pull requests from forks get no secrets, so they skip the preview. The required checks in CI still run.
- `deploy` is not a required check, so a Vercel outage cannot block merges.
- The token must be rotated if it leaks; it only reaches this team.
