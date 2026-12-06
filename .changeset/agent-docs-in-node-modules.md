---
'@ts-pf/contract': minor
'@ts-pf/protocol': minor
'@ts-pf/server': minor
'@ts-pf/client': minor
'@ts-pf/http': minor
'@ts-pf/server-http': minor
'@ts-pf/client-http': minor
'@ts-pf/file': minor
'@ts-pf/stream': minor
'@ts-pf/docs': minor
'@ts-pf/openapi': minor
'@ts-pf/codegen': minor
'@ts-pf/message': minor
'@ts-pf/message-server': minor
'@ts-pf/message-client': minor
'@ts-pf/swr': minor
'@ts-pf/mvc-kit': minor
'@ts-pf/astro': minor
'@ts-pf/mcp': minor
---

Agent docs now ship as plain markdown under `agent/` instead of one skill per package. Twenty synced skills put several KB of names and descriptions in an agent's context on every turn, listed only the packages a project had installed, and relied on `npx skills experimental_sync`.

- Each package ships `agent/<pkg>.md` (read it at `node_modules/@ts-pf/<pkg>/agent/<pkg>.md`). The `Do` / `API` / `Pair with` / `Don't` content is unchanged.
- `@ts-pf/contract` ships `agent/ts-pf.md`: the Fetch happy path and a catalog of every `@ts-pf/*` package, including opt-in packages the app has not installed, with the install command to propose. Its `agent/ts-pf/compose.md` and `agent/ts-pf/opt-in.md` hold the compose, browser-bundle lint, and opt-in snippets.
- `@ts-pf/contract` ships one stub skill, `ts-pf`, for tools that sync skills. It only points at the entry file.

**Migrating:** add one line to your `AGENTS.md` / `CLAUDE.md`: `This project uses ts-pf. Before touching contracts, servers, clients, codecs or MCP tools, read node_modules/@ts-pf/contract/agent/ts-pf.md.` The old `ts-pf-*` and `ts-pf-app` skills are no longer provided, so a skill sync removes them; delete any copies that remain in your agent skill folders. Without a `node_modules` folder (pnpm or Yarn PnP), read the same files from the repo at your installed tag.
