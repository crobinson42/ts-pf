# Consumer agent docs

Index only. Agent docs live next to the package they describe so they version with that package, and ship in the npm tarball under `agent/`. A consumer's agent reads them from `node_modules/@ts-pf/<pkg>/agent/<pkg>.md`. Do not put `SKILL.md` files here.

Entry point: `@ts-pf/contract` ships `agent/ts-pf.md` (happy path plus a catalog of every package, including ones the app has not installed). The app's `AGENTS.md` / `CLAUDE.md` carries one line pointing at it (`npx @ts-pf/contract`, the `@ts-pf/contract` bin, adds it). The docs site serves the latest copies and an `llms.txt` index for installs without `node_modules`. `@ts-pf/contract` also ships one stub skill, `ts-pf`, for tools that sync skills; it only points at the entry file. Uninstalled opt-in packages are discovered from the catalog, then `npm i @ts-pf/<pkg>@^<major>` (`<major>` = the installed `@ts-pf/contract` major) and read the package's file.

| Doc | Path | Job |
|---|---|---|
| Entry | `packages/contract/agent/ts-pf.md` | Catalog, Fetch happy path, names, don'ts |
| Compose | `packages/contract/agent/ts-pf/compose.md` | Feature slices, two servers, browser-bundle lint rule |
| Opt-in | `packages/contract/agent/ts-pf/opt-in.md` | Happy-path snippets for packages not yet installed |
| Stub skill | `packages/contract/skills/ts-pf/` | Points a skill-syncing tool at the entry file |
| `@ts-pf/contract` | `packages/contract/agent/contract.md` | `procedure` / `router`, schemas, typed errors, `.expand()` |
| `@ts-pf/protocol` | `packages/protocol/agent/protocol.md` | `PFError`, envelope, `PROTOCOL.md` |
| `@ts-pf/server` | `packages/server/agent/server.md` | `createImplementer`, middleware, `runProcedure` |
| `@ts-pf/client` | `packages/client/agent/client.md` | `createClient`, `asResult`, call plugins |
| `@ts-pf/http` | `packages/http/agent/http.md` | `JsonCodec`, `RpcCodec`, path helpers |
| `@ts-pf/server-http` | `packages/server-http/agent/server-http.md` | `FetchHandler`, HTTP `HandlerPlugin`s |
| `@ts-pf/client-http` | `packages/client-http/agent/client-http.md` | `FetchLink`, Fetch interceptors |
| `@ts-pf/file` | `packages/file/agent/file.md` | `MultipartCodec` |
| `@ts-pf/stream` | `packages/stream/agent/stream.md` | `StreamCodec` + `SseCodec` + `stream()` |
| `@ts-pf/docs` | `packages/docs/agent/docs.md` | `docs()` / `catalog()` |
| `@ts-pf/openapi` | `packages/openapi/agent/openapi.md` | `openapi()` OpenAPI 3.1 |
| `@ts-pf/codegen` | `packages/codegen/agent/codegen.md` | `emit()` / `emitFiles()` / `catalogHash()` / `diffCatalog()` |
| `@ts-pf/message` | `packages/message/agent/message.md` | JSON text frames, duplex adapters |
| `@ts-pf/message-server` | `packages/message-server/agent/message-server.md` | `DuplexHandler` / `PortHandler` / `WsHandler` / `StdioHandler` |
| `@ts-pf/message-client` | `packages/message-client/agent/message-client.md` | `DuplexLink` / `PortLink` / `WsLink` / `StdioLink` |
| `@ts-pf/swr` | `packages/swr/agent/swr.md` | `createSwr` |
| `@ts-pf/mvc-kit` | `packages/mvc-kit/agent/mvc-kit.md` | `bindClient` / `issuesToFieldErrors` / `taskIssues` |
| `@ts-pf/astro` | `packages/astro/agent/astro.md` | `createAstroHandler` / `createAstroLocalClient` / `createAstroClient` |
| `@ts-pf/mcp` | `packages/mcp/agent/mcp.md` | `createToolkit` / `all` / `bindTools` / `createMcpFactory` (MCP tools), host search (`hybridSearch` / `denseSearch`) |

Library (unpublished) skill: [`.agents/skills/ts-pf-library/`](../.agents/skills/ts-pf-library/).
