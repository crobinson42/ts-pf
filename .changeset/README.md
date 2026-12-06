# Changesets

This repo uses [Changesets](https://github.com/changesets/changesets) to version and publish `@ts-pf/*` packages to the npm `latest` dist-tag. Do not run `changeset pre enter`.

## PRs

When a PR changes a published package, add a changeset and commit it with the PR:

```sh
npx changeset
```

Pick the packages, the bump (`patch` / `minor` / `major`), and a changelog summary. Examples are private and ignored.

Every published package is in one `fixed` group in `config.json`, so they share one version: any changeset bumps every published package to the same next version (the highest bump among pending changesets wins). Changelog entries still go only to the packages a changeset names.

Pick the bump by semver (DECISIONS.md "Semver from 1.0"). `major`: removing or renaming an export, entry point, or `bin`; narrowing what a caller may pass; changing an inferred type so correct code stops compiling; changing documented runtime behavior; a wire change older peers reject; raising `engines.node` or a peer floor. `minor`: new exports, options, entry points, or a widened peer range. `patch`: fixes that make types or runtime match the docs (say so if code relying on the old type may stop compiling), and doc / agent-doc changes. Exports tagged `@internal` make no promise to consumers, but older siblings import them, so within a major they may only gain; changing or removing one is a `major`. A `major` in any package takes every package to the next major, so batch breaking changes.

New published packages start at `0.0.0`, need a changeset, and must be added to the `fixed` group in `config.json` (exact name; `npm run check:deps` fails otherwise). They also ship `agent/<pkg>.md` with `"files"` including `agent`, and a row in the entry file's catalog (`packages/contract/agent/ts-pf.md`), a `keywords` array (shared family terms plus package-specific), a `LICENSE` copy of the root file, and `engines.node >=22`. New examples must be added to `config.json` `ignore`.

## Release

On `main`, the [release workflow](../.github/workflows/release.yml) opens a **Version packages** PR when unpublished changesets exist. Merging that PR publishes to npm as `latest`, pushes git tags, and creates GitHub Releases (`changesets/action` `publish-script`). The same workflow deploys the Starlight site (`site/`) to [crobinson42.github.io/ts-pf](https://crobinson42.github.io/ts-pf/).

The action's default `github-token` (the workflow `GITHUB_TOKEN`) can only open that PR if the repo allows it: **Settings → Actions → General → Workflow permissions → Allow GitHub Actions to create and approve pull requests**. Also set **Read and write permissions**. After changing this, re-run the `release` workflow.

```sh
npm install @ts-pf/contract
```

Local equivalent, with at least one pending changeset (`changeset version` exits 1 without one; it also needs `GITHUB_TOKEN` in the environment because `config.json` uses `@changesets/changelog-github` to link PRs and authors; a read-only token is enough):

```sh
GITHUB_TOKEN=<token> npm run changeset:version   # consumes .changeset/*.md, writes versions + CHANGELOG.md, refreshes the lockfile
npm run build
npm run changeset:publish   # npm dist-tag `latest`
```

The GitHub Action does **not** run `version` / `publish` through a shell. Use npm scripts (`npm run changeset:version`, `npm run changeset:publish`), not `cmd && other`. Do not publish in a separate step after the action — that skips git tag push and GitHub Releases. `changeset:publish` must reach `changeset publish` with the environment intact: `changesets/action` v2 passes `CHANGESETS_OUTPUT` and reads the published packages from it to push tags and create Releases, and fails without it.

Published packages' internal `@ts-pf/*` dependencies are `^` plus the current workspace version (a new package writes each one by hand). `changeset version` raises those floors to the released version; it does **not** rewrite `"*"`, so `"*"` would publish as-is. `npm run check:deps` fails on `"*"`, an exact pin, or any other range.

## Trusted publishing

1. Reserve is already done (`@ts-pf` on npm).
2. Each `@ts-pf/*` package has a [trusted publisher](https://docs.npmjs.com/trusted-publishers). Fields are case-sensitive and cannot be edited later (delete + recreate):
   - Organization or user: `crobinson42`
   - Repository: `ts-pf`
   - Workflow filename: `release.yml` (filename only, including `.yml` — not `release`, not `.github/workflows/release.yml`)
   - Environment: leave empty
   - **Allow `npm publish`**. Configs created after 3 Sep 2026 default to `npm stage publish` only; Changesets runs `npm publish` and npm reports that mismatch as `ENEEDAUTH`.
   Do not set `NPM_TOKEN`. Do not pass `registry-url` to `actions/setup-node` (an empty `_authToken` makes npm skip OIDC). `id-token: write` is enough. The release job runs `scripts/probe-npm-oidc.mjs` before publish so a failed exchange prints the registry message instead of a bare `ENEEDAUTH`.

   A 404 `OIDC token exchange error - package not found` means **no matching trusted publisher**, not that the package is unpublished. Confirm on the package Settings page, or create them all locally with interactive 2FA (`npm` ≥ 11.15.0; a bypass-2FA GAT will 403):

   ```sh
   bash scripts/trust-github-publishers.sh
   ```

   The first `npm trust` prompts for 2FA. Enable **skip 2FA for 5 minutes** on npmjs.com so the rest of the loop can finish.
3. Enable **Settings → Actions → General → Workflow permissions**: **Read and write permissions** and **Allow GitHub Actions to create and approve pull requests** (`https://github.com/crobinson42/ts-pf/settings/actions`).
4. Push / merge to `main`. The release workflow opens the version PR.
5. Merge the version PR. Packages publish to `latest`, and the action pushes tags and opens GitHub Releases.
