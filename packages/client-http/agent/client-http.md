# @ts-pf/client-http

`FetchLink` and `FetchInterceptor`s. Implements `Link`.

Install: `npm i @ts-pf/client-http`

## Do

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

Fetch interceptors see raw `Request` / `Response` / fetch throws, not mapped `PFError`. Retry, cache, and dedupe belong on `createClient`.

Replace a request with `next(new Request(request, { … }))`, built from the one you were given, which keeps its `signal`. `headers` in that init replaces every header: start from `new Headers(request.headers)` (stream input and file uploads fail without the original `content-type`). `new Request(request, …)` uses up the body of `request` unless you pass a new `body`: to call `next()` more than once, build each attempt with `new Request(request.clone(), { signal: request.signal })`. Never a bare `request.clone()`: in Node it can lose the caller's abort after a GC.

A relative `url` (`'/rpc'`) resolves against the page in a browser. In Node (SSR, tests) `new Request('/rpc/x')` throws `Failed to parse URL`: pass `baseUrl: string | URL`. `FetchLink` resolves it once in the constructor (`new URL(url, baseUrl).href`): `'/rpc'` against `'https://h/app/'` is `https://h/rpc`, `'rpc'` is `https://h/app/rpc`. An absolute `url` ignores `baseUrl`; a malformed `baseUrl` throws `TypeError` at construction (relative `url`). Without `baseUrl` a relative `url` is untouched (fails on the first call outside a browser).

```ts no-check
new FetchLink({ url: '/rpc', baseUrl: 'http://localhost:3000' })
```

Headers for every call go in the `headers` option: an object, or a function (sync or async) that runs once each time `FetchLink` builds a request: again for each `RetryPlugin` attempt, but not for each `next()` in an interceptor (a throw rejects the call with that error as is, not wrapped in a `PFError`). `FetchLink` sets `content-type` and `x-ts-pf-protocol` itself, and its values win:

```ts no-check
new FetchLink({
  url: '/rpc',
  headers: async () => ({ authorization: `Bearer ${await getToken()}` }),
})
```

A custom `fetch` is called with one argument, the `Request`: its type is `typeof fetch`, but `FetchLink` never passes `init`. Pass that request straight to `fetch(request)`, or `fetch(request, { … })` for options such as `credentials`, never wrapped in another `Request`.

## Errors

On a unary failure the rejected `PFError.status` is the HTTP response status (declared `NOT_FOUND { status: 404 }` → `404`; declared code with no status → `400`). Failures after a stream has started (`StreamCodec` / `SseCodec`) have `status` `undefined`; network / abort failures are `localFailure` (`status: 0`, `local: true`). Switch on `code`.

`FetchLink` sends `x-ts-pf-protocol: 1`. A response whose `x-ts-pf-protocol` is present and not `1` is never decoded: the call rejects with `INTERNAL`, `status` = the HTTP status, message `Unsupported protocol version (x-ts-pf-protocol: <value>)`, and `cause` = the `Response`. It came from a server, so it is not a local failure (`isLocalFailure` is false) and `RetryPlugin` does not retry it by default. A response without the header that fails to decode is the same shape with message `Non-RPC response (HTTP …)` (a proxy page, not a ts-pf server).

## API

- `FetchLink`
- `FetchInterceptor`

## Pair with

- Client: [`@ts-pf/client`](../../client/agent/client.md)
- Server: [`@ts-pf/server-http`](../../server-http/agent/server-http.md)
- Codecs: [`@ts-pf/file`](../../file/agent/file.md) / [`@ts-pf/stream`](../../stream/agent/stream.md) (JSONL and SSE) via `{ codec }`

## Don't

- Retry / cache / dedupe here (`RetryPlugin` / `DedupePlugin` / `CachePlugin` on `createClient`). Rewriting the method is fine: the userland GET bridge's client half (`getInterceptor`, `examples/plugins/src/get-link.ts`; see [`@ts-pf/server-http`](../../server-http/agent/server-http.md) "Cacheable reads") is a `FetchInterceptor`.
- `isLocalFailure` inside Fetch interceptors.
- Set `headers` in a custom `fetch` (`fetch(input, { ...init, headers })`). They replace every header on the request, including `content-type` and `x-ts-pf-protocol`: plain JSON calls can still work, but stream input and file uploads fail with `400` `Invalid JSON`. Use the `headers` option or an interceptor.
- Set `signal` in a custom `fetch`: it replaces the caller's, so aborting the call no longer reaches the request.
- Use a relative `url` in Node, SSR, or tests without `baseUrl`, or pass a URL string to `fetch` yourself.
