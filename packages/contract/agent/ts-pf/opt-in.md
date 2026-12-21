# ts-pf: opt-in happy paths

Snippets for packages the app may not have installed, so their own agent doc is not on disk yet. Install the package (`npm i @ts-pf/<pkg>@^<major>`, `<major>` = the installed `@ts-pf/contract` major), then read `node_modules/@ts-pf/<pkg>/agent/<pkg>.md` for the API list and Don'ts before going past the snippet. Entry file: [`ts-pf.md`](../ts-pf.md).

File, stream, SSE, and message are opt-in codecs and transports: the default handler and link stay JSON. Docs, OpenAPI, codegen, SWR, mvc-kit, Astro, and MCP are other opt-in packages.

## File / Blob — `@ts-pf/file`

```ts
import { MultipartCodec } from '@ts-pf/file'
import { FetchHandler } from '@ts-pf/server-http'
import { FetchLink } from '@ts-pf/client-http'

const codec = new MultipartCodec() // optional { maxFiles, maxFileSize, inner }
new FetchHandler(app, { codec })
new FetchLink({ url: '/rpc', codec })
```

## Streams — `@ts-pf/stream`

```ts
import { procedure } from '@ts-pf/contract'
import { z } from 'zod'
import { stream, StreamCodec } from '@ts-pf/stream'
import { FetchHandler } from '@ts-pf/server-http'
import { FetchLink } from '@ts-pf/client-http'

const codec = new StreamCodec()
new FetchHandler(app, { codec })
new FetchLink({ url: '/rpc', codec })

procedure.output(stream(z.object({ token: z.string() })))
```

## SSE — `@ts-pf/stream`

```ts
import { procedure } from '@ts-pf/contract'
import { z } from 'zod'
import { SseCodec, stream } from '@ts-pf/stream'
import { FetchHandler } from '@ts-pf/server-http'
import { FetchLink } from '@ts-pf/client-http'

const codec = new SseCodec() // optional { inner, keepAliveMs } — default 15_000; 0 disables pings
new FetchHandler(app, { codec })
new FetchLink({ url: '/rpc', codec })

procedure.output(stream(z.object({ token: z.string() })))
```

`@ts-pf/sse` was merged into `@ts-pf/stream` at 1.0; do not install it.

A throw inside an `async function*` handler is an in-band failure on a 200. To refuse a call with a real HTTP status, throw in an async handler that returns the stream (see `@ts-pf/stream`'s agent doc).

## Message — `@ts-pf/message-server` / `@ts-pf/message-client`

```ts
import { PortHandler } from '@ts-pf/message-server'
import { PortLink } from '@ts-pf/message-client'
import { createClient } from '@ts-pf/client'

const { port1, port2 } = new MessageChannel()
new PortHandler(app).bind(port1, { context: { db } })
const client = createClient<typeof contract>(new PortLink({ port: port2 }))
```

Minimal Port example. Read `node_modules/@ts-pf/message-server/agent/message-server.md` and `node_modules/@ts-pf/message-client/agent/message-client.md` for WS / stdio (`./stdio`), and for `DuplexHandler` / `DuplexLink` over your own `Duplex` (Electron IPC, Chrome runtime port, WebTransport).

## Catalog / OpenAPI / codegen — `@ts-pf/docs` / `@ts-pf/openapi` / `@ts-pf/codegen`

```ts
import { procedure } from '@ts-pf/contract'
import { docs, catalog } from '@ts-pf/docs'
import { openapi } from '@ts-pf/openapi'
import { emit, catalogHash } from '@ts-pf/codegen'
import { writeFileSync } from 'node:fs'

procedure.meta(docs('Find a planet by id')) // or docs({ description?, summary?, tags?, deprecated?, hidden? })
const spec = catalog(contract, { prefix: '/rpc' })
openapi(spec, { info: { title: 'Planet API', version: '1.0.0' } })
writeFileSync('contract.d.ts', emit(spec))
catalogHash(spec) // 'sha256:<hex>'
```

Serve `catalog.json` / OpenAPI JSON in userland, not from `FetchHandler`.

## SWR — `@ts-pf/swr`

```ts
import { createSwr } from '@ts-pf/swr'
import useSWR from 'swr'

const swr = createSwr(client)
const { data, error } = useSWR(
  swr.planet.find.key({ input: { id: 123 } }),
  swr.planet.find.fetcher(),
)
```

## mvc-kit — `@ts-pf/mvc-kit`

```ts no-check
import { bindClient, issuesToFieldErrors } from '@ts-pf/mvc-kit'
import { asResult } from '@ts-pf/client'
import { Resource } from 'mvc-kit'

class PlanetsResource extends Resource<Planet> {
  private rpc = bindClient(client, this)

  async loadById(id: number) {
    this.upsert(await this.rpc.planet.find({ id }))
  }
}

const result = await asResult(this.rpc.planet.create(input))
if (!result.ok && result.error.code === 'VALIDATION') {
  this.form.setErrors(issuesToFieldErrors(result.error.data.issues))
}
```

`bindClient` injects the Resource/ViewModel disposal signal. With mvc-kit 4.11+, disposal makes the cut-off call reject with an abort error, while mvc-kit keeps that abort out of the task's tracked error state; older supported versions resolve it as `undefined` with the same clean state. Read the package agent doc for the full abort and error-classification contract.

## Astro — `@ts-pf/astro`

```ts
import { createAstroHandler, withBase } from '@ts-pf/astro/server'

export const prerender = false

export const ALL = createAstroHandler(handler, {
  prefix: withBase(import.meta.env.BASE_URL, '/rpc'),
  context: (astro) => ({ db, user: astro.locals.user }),
})
```

```ts
import { createAstroLocalClient } from '@ts-pf/astro/server'

const caller = await createAstroLocalClient(app, Astro, contextFromAstro)
const planet = await caller.planet.find({ id: 1 })
```

```ts bundler
import { createAstroClient, withBase } from '@ts-pf/astro/client'
import type { contract } from './contract'

export const client = createAstroClient<typeof contract>({
  prefix: withBase(import.meta.env.BASE_URL, '/rpc'),
})
```

On-demand endpoint (`ALL`, `prerender = false`). Pages call `createAstroLocalClient` in-process. Islands import `@ts-pf/astro/client` or `@ts-pf/astro`, never `@ts-pf/astro/server`.

## MCP — `@ts-pf/mcp`

```ts
import { createMcpFactory } from '@ts-pf/mcp/sdk'

export const factory = createMcpFactory(app, { name: 'planets', version: '1.0.0' })
```

Every procedure becomes a tool (`planet.find` → `planet_find`); serve with `createMcpHandler(factory)` from `@modelcontextprotocol/server` or `serveStdio(factory)` from `@modelcontextprotocol/server/stdio` (SDK v2). Shape tools with `createToolkit(contract)` (`.describe` / `.inject` / `.output` / `.errors`), split with `$toolset` / `$host`, and gate drift with `$coverage`. Contract files import only `@ts-pf/mcp/meta` (`mcp({ effect })`).
