---
'@ts-pf/contract': minor
---

Add the `ts-pf-init` bin to `@ts-pf/contract`. `npx @ts-pf/contract` (run it in a project that has the package installed) adds the one-line pointer to the ts-pf agent docs (`node_modules/@ts-pf/contract/agent/ts-pf.md`) to `AGENTS.md`, else `CLAUDE.md`, else a new `AGENTS.md`. Re-running it changes nothing; `--dry-run` previews and `--file <path>` picks the file (use `--file CLAUDE.md` for Claude Code when you keep both). It is a bin, not an export: `exports` is unchanged and the library never imports it.
