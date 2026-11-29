# @ts-pf/client-http

`FetchLink` and `FetchInterceptor`s. Implements `Link` from [`@ts-pf/client`](../client). Analog of [`@ts-pf/message-client`](../message-client).

Agent skill: [`skills/ts-pf-client-http/`](skills/ts-pf-client-http/). Sync with `npx skills experimental_sync -y`.

Fetch interceptors wrap `Request` / `Response` inside `FetchLink` (headers, raw HTTP). They do not see structured RPC input or mapped `PFError`. Retry, cache, and in-flight dedupe belong on `createClient` as call interceptors / `CallPlugin`s (`RetryPlugin`, `DedupePlugin`, `CachePlugin`).

```ts
import { createClient, RetryPlugin } from '@ts-pf/client'
import { FetchLink } from '@ts-pf/client-http'

const client = createClient<typeof contract>(
  new FetchLink({
    url: '/rpc',
    interceptors: [
      async ({ request, next }) => {
        request.headers.set('x-trace', '1')
        return next(request)
      },
    ],
  }),
  { plugins: [new RetryPlugin()] },
)
```

To replace the request, pass `next()` a `new Request(request, { … })` built from the one you were given, which keeps its `signal`. `headers` in that init replaces every header, so start from `new Headers(request.headers)`: without the original `content-type`, stream input and file uploads fail. `new Request(request, …)` also uses up the body of `request` unless you pass a new `body`. To call `next()` more than once, build each attempt with `new Request(request.clone(), { signal: request.signal })`, and don't pass a bare `request.clone()`: in Node it can lose the caller's abort after a garbage collection. A custom `fetch` should pass its request straight to `fetch(request, init)`, not wrap it in another `Request`.

`FetchLink` sends `x-ts-pf-protocol: 1`. A response whose `x-ts-pf-protocol` is present and not `1` is not decoded; the call rejects with `INTERNAL`, the HTTP status, and message `Unsupported protocol version (x-ts-pf-protocol: <value>)` — not a local failure, so `RetryPlugin` does not retry it by default. A response without the header that fails to decode is `INTERNAL` with the HTTP status (`Non-RPC response (HTTP …)`).

Do not import this package from `@ts-pf/server-http` (prod).
