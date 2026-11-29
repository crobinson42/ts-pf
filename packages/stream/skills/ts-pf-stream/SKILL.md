---
name: ts-pf-stream
description: "Use when streaming root AsyncIterable over ts-pf with stream(), StreamCodec (JSONL), or SseCodec (text/event-stream output). Triggers: @ts-pf/stream, StreamCodec, SseCodec, SSE_CONTENT_TYPE, stream(), application/jsonl, server-sent events, @ts-pf/sse."
---

# @ts-pf/stream

Opt-in codecs for root `AsyncIterable` input and output. JSON calls stay JSON. `StreamCodec` frames streams as `application/jsonl`; `SseCodec` frames stream output as `text/event-stream`.

Install: `npm i @ts-pf/stream`

Link for agents: `npx skills experimental_sync -y`

## Do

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

Root only. Same codec on handler and link. A failure line after the stream started rejects the iterator with a `PFError` whose `status` is `undefined` (the response was already 200); switch on `code`. Item checks follow the server validation flags. Stream input items are checked unless `validation.input` is `false`. Stream output items are checked only when `validation.output` is `true`. An input `stream(item)` takes items of the item schema's input type from the sender; the handler iterates parsed items:

```ts no-check
new FetchHandler(app, { codec, validation: { output: true } })
```

A `stream()` procedure on a non-streaming codec (the default `JsonCodec`, `MultipartCodec`) is `400 BAD_REQUEST` `Stream procedure requires a streaming codec` before the handler runs.

Cleanup hangs off `signal`, not a generator's `finally`. A client cancel (or a message `cancel` before the handler resolved) calls the stream's `return()` once, but an async generator that was never pulled completes on `return()` without running its body, so its `finally` never runs, and a generator waiting on an `await` between yields does not see `return()` until its next `yield`. Over HTTP the handler's `signal` is `request.signal`, which fires on disconnect when your host aborts it:

```ts no-check
chat: impl.chat.handler(async function* ({ signal }) {
  const sub = subscribe()
  signal?.addEventListener('abort', () => sub.close(), { once: true })
  for await (const token of sub) yield { token }
})
```

A host that only cancels the response body calls `return()` without aborting `signal`, so if your host does that, return a hand-written iterator whose `return()` does the same cleanup. Guard it so it runs once.

On the client, leaving the `for await` early (`break`, or a throw in the loop) cancels the response body, which ends the request. To stop a loop that is waiting for the next item, or to drop a stream you never read, abort the call's `signal`:

```ts no-check
const ac = new AbortController()
const tokens = await client.chat({ prompt }, { signal: ac.signal })
// elsewhere: ac.abort()
```

With an in-process `fetch` that calls `FetchHandler`, the abort only reaches the handler's `signal`, so the handler has to react to it.

If a `FetchInterceptor` clones the response, read or cancel the clone too: the server's stream stays open until both copies are done.

### Server-sent events

`SseCodec` frames stream **output** as `text/event-stream`; input streams stay JSONL. Same `stream()` contracts, same rule: the same codec on handler and link.

```ts
import { SseCodec } from '@ts-pf/stream'
import { FetchHandler } from '@ts-pf/server-http'
import { FetchLink } from '@ts-pf/client-http'

const codec = new SseCodec() // optional { inner, keepAliveMs } — default 15_000; 0 disables pings
new FetchHandler(app, { codec })
new FetchLink({ url: '/rpc', codec })
```

An `event: error` after the stream started rejects the iterator with a `PFError` whose `status` is `undefined`; switch on `code`. `@ts-pf/sse` was merged into this package at 1.0: import `SseCodec` / `SSE_CONTENT_TYPE` from `@ts-pf/stream`.

## API

- `StreamCodec`, `stream()`
- `SseCodec`, `SSE_CONTENT_TYPE`

## Pair with

- `ts-pf-server-http` / `ts-pf-client-http`

## Don't

- Nested streams or File/Blob in items (`BAD_REQUEST`).
- Rely on a generator's `finally` for cleanup (skipped if the stream is cancelled before the first pull, delayed while the generator waits on an `await`); close resources from `signal`.
- Install `@ts-pf/sse` (merged here at 1.0; the old package is not updated).
- EventSource clients, Last-Event-ID, EventPublisher.
- Fold SSE into `@ts-pf/server-http`.
