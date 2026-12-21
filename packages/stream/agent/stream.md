# @ts-pf/stream

Opt-in codecs for root `AsyncIterable` input and output. JSON calls stay JSON. `StreamCodec` frames streams as `application/jsonl`; `SseCodec` frames stream output as `text/event-stream`.

Install: `npm i @ts-pf/stream`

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

A throw inside an `async function*` handler is after the response is committed: over HTTP the client gets a `200` and the error arrives in-band as a failure item (`PFError` keeps its `code`, any other throw becomes `INTERNAL`; `status` is `undefined`). The server does not pull a first item before committing, so a refusal inside a generator is never an HTTP 4xx. To refuse with a real status (auth, preconditions), check first in an async (non-generator) handler and return the stream; the throw then answers the normal JSON failure with its status and no stream:

```ts no-check
chat: impl.chat.handler(async ({ input, context }) => {
  if (!context.user) {
    throw new PFError({ code: 'UNAUTHORIZED', status: 401 }) // HTTP 401, no stream
  }
  return tokens(input.prompt) // an async generator: errors in it are in-band
}),
```

Cleanup hangs off `signal`, not a generator's `finally`. A client cancel (or a message `cancel` before the handler resolved) calls the stream's `return()` once, but an async generator that was never pulled completes on `return()` without running its body, so its `finally` never runs, and a generator waiting on an `await` between yields does not see `return()` until its next `yield`. Over HTTP the handler's `signal` is `request.signal`; it fires on client disconnect when your host aborts the request (reliable since 1.1.3):

```ts no-check
chat: impl.chat.handler(async function* ({ signal }) {
  const sub = subscribe()
  signal?.addEventListener('abort', () => sub.close(), { once: true })
  for await (const token of sub) yield { token }
})
```

A host that only cancels the response body calls the stream's `return()` without aborting `signal`; if your host does that, return a hand-written iterator whose `return()` does the same cleanup. Guard it so it runs once.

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

- [`@ts-pf/server-http`](../../server-http/agent/server-http.md) / [`@ts-pf/client-http`](../../client-http/agent/client-http.md)

## Don't

- Nested streams or File/Blob in items (`BAD_REQUEST`).
- Throw a refusal (auth, preconditions) inside an `async function*` and expect a 4xx: it is a `200` with an in-band failure. Check in an async handler that returns the stream.
- Rely on a generator's `finally` for cleanup (skipped if the stream is cancelled before the first pull, delayed while the generator waits on an `await`); close resources from `signal`.
- Install `@ts-pf/sse` (merged here at 1.0; the old package is not updated).
- EventSource clients, Last-Event-ID, EventPublisher.
- Fold SSE into `@ts-pf/server-http`.
