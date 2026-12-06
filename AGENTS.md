# ts-pf agent instructions

This repository's **rules** live in [`.agents/rules.md`](.agents/rules.md). Read and follow them for every task. The rationale behind each lock is in [`DECISIONS.md`](DECISIONS.md).

When implementing, reviewing, or extending the library, also load the **ts-pf-library** skill at [`.agents/skills/ts-pf-library/SKILL.md`](.agents/skills/ts-pf-library/SKILL.md).

Consumer agent docs live in `packages/<pkg>/agent/<pkg>.md` and ship on npm; a consumer's agent reads them from `node_modules/@ts-pf/<pkg>/agent/<pkg>.md`. `packages/contract/agent/ts-pf.md` is the entry file (happy path plus a catalog of every package, so the agent learns about opt-in packages the app has not installed); `@ts-pf/contract` also ships one stub skill, `ts-pf`, that only points at it. Agent docs version with their package. Index: `skills/README.md`. No library `postinstall`, no published `@ts-pf/skills` package. Library PRs still update the matching agent doc in the same change as a public API / name / happy-path (and the snippet in `agent/ts-pf/opt-in.md` when that happy path is opt-in); `npm run check:skills` is part of done.

The human docs site is `site/` (`@ts-pf/site`, private). It is not `packages/docs` — that name is the procedure-catalog library. Package pages are generated from each published `README.md`; guides from `docs/*.md`; getting started from the root README; protocol from `packages/protocol/PROTOCOL.md`. Those generated files are gitignored. A published package's README is its docs page. Do not add a hand-written Starlight page for a package. `npm run dev -w @ts-pf/site` serves http://localhost:4321/ts-pf/.

> **Note:** Always use a subagent after implementing a change to review and evaluate `.agents/**` and `packages/*/agent/**` files for correctness, completeness, and consistency. The subagent should also check for any missing or outdated documentation.

Focus on clean code and clear architecture. Avoid unnecessary complexity and ensure that the code is easy to understand and maintain.

**Remember**: Code quality is not negotiable. Clear, maintainable code enables rapid development and confident refactoring.