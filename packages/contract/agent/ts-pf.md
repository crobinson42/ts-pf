# ts-pf

Contract-first TypeScript RPC. One procedure model; Fetch is an adapter. This file is the entry point: the package catalog and the happy path. Each package's API list and Don'ts live in its own `agent/<pkg>.md`.

Install: `npm i @ts-pf/contract @ts-pf/server @ts-pf/server-http @ts-pf/client @ts-pf/client-http`

Keep every `@ts-pf/*` package on the same major (they release together on one version and follow semver). Internal dependencies are `^` ranges, so `npm update` within a major keeps one copy of each; cross a major in one install command for every `@ts-pf/*` package. Two copies (two majors) break TypeScript private-member checks and raw `instanceof PFError`; use `isPFError`.

## How to use this

1. `ls node_modules/@ts-pf` lists what is installed.
2. Before you touch a package's API, read `node_modules/@ts-pf/<pkg>/agent/<pkg>.md` (for `server-http`: `node_modules/@ts-pf/server-http/agent/server-http.md`). It matches the installed version.
3. If the task needs a package that is **not** installed, find it in the catalog, run `npm i @ts-pf/<pkg>@^<major>` (`<major>` = the installed `@ts-pf/contract` major), then read its file. Do not invent an API from a package name. Do not assume an opt-in package is already a dependency, and do not import one because this catalog mentioned it.
4. Without `node_modules` (pnpm PnP, Yarn PnP): read the same file from the package's repo folder, `packages/<pkg>/agent/<pkg>.md` in `github.com/crobinson42/ts-pf` at the installed tag, or the latest copies listed at `https://crobinson42.github.io/ts-pf/llms.txt`.

## Do

```ts
import { procedure, router } from '@ts-pf/contract'
import { createImplementer } from '@ts-pf/server'
import { FetchHandler } from '@ts-pf/server-http'
import { createClient } from '@ts-pf/client'
import { FetchLink } from '@ts-pf/client-http'
import { z } from 'zod'

export const contract = router({
  planet: {
    find: procedure
      .input(z.object({ id: z.number() }))
      .output(z.object({ id: z.number(), name: z.string() }))
      .errors({ NOT_FOUND: { status: 404, data: z.object({ id: z.number() }) } }),
  },
})

const impl = createImplementer(contract).$context<{ db: Db }>()
export const app = impl.router({
  planet: {
    find: impl.planet.find.handler(async ({ input, context, errors }) => {
      const row = await context.db.planets.get(input.id)
      if (!row) throw errors.NOT_FOUND({ id: input.id })
      return row
    }),
  },
})

const handler = new FetchHandler(app)
await handler.handle(request, { prefix: '/rpc', context: { db } })

const client = createClient<typeof contract>(new FetchLink({ url: '/rpc' }))
await client.planet.find({ id: 1 })
```

Name the implemented router `app`. `new FetchHandler(app)` infers the context type from `app`, so `handle(request, { context })` is checked against `$context<{ db: Db }>()`; the same holds for `createLocalClient`, the message handlers, and Astro. Only a tree from `impl.router()` carries that type; a plain object of handlers infers `unknown`. `createClient` needs `<typeof contract>` (or a `ContractClient<typeof contract>` annotation); without it the result is a `{ '~error': ... }` type, not an empty client. Wire: `@ts-pf/protocol` `PROTOCOL.md`. Input schemas are checked unless `validation.input` is `false`. Output schemas, including `stream()` items, are checked only when `validation.output` is `true` on `FetchHandler`, a message handler, `createLocalClient`, or `runProcedure`.

## Catalog

Core (the default install): `contract`, `protocol`, `server`, `client`, `http`, `server-http`, `client-http`. Everything else is opt-in. Happy-path snippets for opt-in packages: [`ts-pf/opt-in.md`](ts-pf/opt-in.md).

| I want | Package |
|---|---|
| Contract: `procedure` / `router`, schemas, typed errors | `@ts-pf/contract` |
| Output that follows a `populate` / `expand` list in the input | `@ts-pf/contract` (`.expand()`) |
| `PFError`, the wire envelope, `PROTOCOL.md` | `@ts-pf/protocol` |
| Implement a contract: `createImplementer`, middleware (gets the procedure's contract `meta`, for root-level policy), `createLocalClient` | `@ts-pf/server` |
| Call a contract: `createClient`, `asResult`, `RetryPlugin` / `CachePlugin` | `@ts-pf/client` |
| HTTP server / client (`FetchHandler` / `FetchLink`) | `@ts-pf/server-http` + `@ts-pf/client-http` |
| CDN-cacheable GET reads, public REST facade | userland on `@ts-pf/server-http` + `@ts-pf/client-http` (no extra package; see the "Cacheable reads and public REST" section of the `server-http` doc) |
| Codec helpers: `JsonCodec`, `RpcCodec`, path helpers | `@ts-pf/http` |
| File / Blob attachments (`MultipartCodec`) | `@ts-pf/file` |
| Root `AsyncIterable` (JSONL), SSE output | `@ts-pf/stream` (`StreamCodec`, `SseCodec`) |
| WebSocket / stdio / MessagePort / own `Duplex` | `@ts-pf/message` + `@ts-pf/message-server` + `@ts-pf/message-client` |
| Procedure catalog, `docs()` metadata | `@ts-pf/docs` |
| OpenAPI 3.1 document | `@ts-pf/openapi` |
| Split-repo `Contract` `.d.ts` (`emit`), breaking-change check on `catalog()` in CI (`diffCatalog` / `ts-pf-codegen diff`) | `@ts-pf/codegen` |
| React data fetching with SWR | `@ts-pf/swr` |
| mvc-kit Resources | `@ts-pf/mvc-kit` |
| Astro endpoint / pages | `@ts-pf/astro` |
| MCP tools for LLM clients (peer `@modelcontextprotocol/server` for `./sdk`) | `@ts-pf/mcp` |

When the user asks for something in the left column that is not installed, propose the install and read the file first. `@ts-pf/sse` was merged into `@ts-pf/stream` at 1.0; do not install it.

## More

- [`ts-pf/compose.md`](ts-pf/compose.md): feature slices, two servers from one codebase, and the lint rule that keeps server imports out of browser bundles. Read it when you split a server or write client UI.
- [`ts-pf/opt-in.md`](ts-pf/opt-in.md): happy-path snippets for file, stream, SSE, message, catalog / OpenAPI / codegen, SWR, mvc-kit, Astro, and MCP.
- Changing a contract clients already use: [Evolving a contract](https://github.com/crobinson42/ts-pf/blob/main/docs/evolution.md).
- Calling the server from Dart, Swift, Kotlin, Python, Go: [Clients in other languages](https://github.com/crobinson42/ts-pf/blob/main/docs/other-languages.md).

## Names

| Use | Not |
|---|---|
| `procedure` / `router` | `oc` |
| `createImplementer` | `implement` / `os` |
| `FetchHandler` / `PortHandler` / `WsHandler` / `StdioHandler` | `RPCHandler` |
| `CORSPlugin` / `RetryPlugin` / `DedupePlugin` / `CachePlugin` | `*HandlerPlugin` / `*LinkPlugin` (`HandlerPlugin` and `CallPlugin` stay) |
| `FetchLink` / `PortLink` / `WsLink` / `StdioLink` | `RPCLink` |
| `createLocalClient` | `createRouterClient` |
| `asResult` | `safe` |
| `PortHandler.bind` | `upgrade` |
| `stream()` | `eventIterator` |
| `createSwr` | `createSWRUtils` / `swrUtils` |
| `bindClient` | `bind` as a client wrapper / `createMvc` |
| `createAstroHandler` / `createAstroLocalClient` / `createAstroClient` | `RPCHandler` |
| `emit` / `catalogHash` / `diffCatalog` | `generate` / `compile`; `digest` as the only hash name; `compare` / `breaking` / `compat` as the diff name |
| `ts-pf-codegen` | `pf` |
| generated `Contract` | `AppRouter` |
| implemented `app` | `router` (that name is the contract helper) |
| nested `router({ planet: planetContract })` | `mergeRouters` / `compose()` |

## Don't

- Import `@ts-pf/server` from client modules (or `@ts-pf/client` from server modules). The app still installs both.
- Serve REST, OpenAPI, or `catalog.json` from `FetchHandler`.
- Fold WebSocket or SSE into `FetchHandler`. No `.ws()` / `.stdio()` / `.port()` on procedures.
- ClientContext bags. No oRPC `*HandlerPlugin` class names.
- `mergeRouters` / `compose()` / lazy routers — nest `router({ planet: planetContract })`.
- Import an opt-in package before it is installed — install it, then read `node_modules/@ts-pf/<pkg>/agent/<pkg>.md`.
- Client islands and `<script>` import `@ts-pf/astro/client` (or the package root). Endpoint and frontmatter code imports `@ts-pf/astro/server`.
