# @ts-pf/message-client

## 1.8.0

### Patch Changes

- Updated dependencies []:
  - @ts-pf/client@1.8.0
  - @ts-pf/message@1.8.0
  - @ts-pf/protocol@1.8.0

## 1.7.0

### Patch Changes

- Updated dependencies [[`b477d43`](https://github.com/crobinson42/ts-pf/commit/b477d433ee4f4abc6b31c632156100ee32d5b991)]:
  - @ts-pf/client@1.7.0
  - @ts-pf/message@1.7.0
  - @ts-pf/protocol@1.7.0

## 1.6.0

### Patch Changes

- Updated dependencies []:
  - @ts-pf/client@1.6.0
  - @ts-pf/message@1.6.0
  - @ts-pf/protocol@1.6.0

## 1.5.1

### Patch Changes

- Updated dependencies []:
  - @ts-pf/client@1.5.1
  - @ts-pf/message@1.5.1
  - @ts-pf/protocol@1.5.1

## 1.5.0

### Patch Changes

- Updated dependencies []:
  - @ts-pf/client@1.5.0
  - @ts-pf/message@1.5.0
  - @ts-pf/protocol@1.5.0

## 1.4.1

### Patch Changes

- Updated dependencies []:
  - @ts-pf/client@1.4.1
  - @ts-pf/message@1.4.1
  - @ts-pf/protocol@1.4.1

## 1.4.0

### Patch Changes

- Updated dependencies []:
  - @ts-pf/client@1.4.0
  - @ts-pf/message@1.4.0
  - @ts-pf/protocol@1.4.0

## 1.3.0

### Minor Changes

- [#97](https://github.com/crobinson42/ts-pf/pull/97) [`c0d5050`](https://github.com/crobinson42/ts-pf/commit/c0d50503464f0d82cc8d45e4c63b75d660db3c9d) Thanks [@crobinson42](https://github.com/crobinson42)! - Agent docs now ship as plain markdown under `agent/` instead of one skill per package. Twenty synced skills put several KB of names and descriptions in an agent's context on every turn, listed only the packages a project had installed, and relied on `npx skills experimental_sync`.
  
  - Each package ships `agent/<pkg>.md` (read it at `node_modules/@ts-pf/<pkg>/agent/<pkg>.md`). The `Do` / `API` / `Pair with` / `Don't` content is unchanged.
  - `@ts-pf/contract` ships `agent/ts-pf.md`: the Fetch happy path and a catalog of every `@ts-pf/*` package, including opt-in packages the app has not installed, with the install command to propose. Its `agent/ts-pf/compose.md` and `agent/ts-pf/opt-in.md` hold the compose, browser-bundle lint, and opt-in snippets.
  - `@ts-pf/contract` ships one stub skill, `ts-pf`, for tools that sync skills. It only points at the entry file.
  
  **Migrating:** add one line to your `AGENTS.md` / `CLAUDE.md`: `This project uses ts-pf. Before touching contracts, servers, clients, codecs or MCP tools, read node_modules/@ts-pf/contract/agent/ts-pf.md.` The old `ts-pf-*` and `ts-pf-app` skills are no longer provided, so a skill sync removes them; delete any copies that remain in your agent skill folders. Without a `node_modules` folder (pnpm or Yarn PnP), read the same files from the repo at your installed tag.

### Patch Changes

- Updated dependencies [[`c0d5050`](https://github.com/crobinson42/ts-pf/commit/c0d50503464f0d82cc8d45e4c63b75d660db3c9d)]:
  - @ts-pf/protocol@1.3.0
  - @ts-pf/client@1.3.0
  - @ts-pf/message@1.3.0

## 1.2.0

### Patch Changes

- Updated dependencies []:
  - @ts-pf/client@1.2.0
  - @ts-pf/message@1.2.0
  - @ts-pf/protocol@1.2.0

## 1.1.5

### Patch Changes

- Updated dependencies []:
  - @ts-pf/client@1.1.5
  - @ts-pf/message@1.1.5
  - @ts-pf/protocol@1.1.5

## 1.1.4

### Patch Changes

- Updated dependencies []:
  - @ts-pf/client@1.1.4
  - @ts-pf/message@1.1.4
  - @ts-pf/protocol@1.1.4

## 1.1.3

### Patch Changes

- Updated dependencies []:
  - @ts-pf/client@1.1.3
  - @ts-pf/message@1.1.3
  - @ts-pf/protocol@1.1.3

## 1.1.2

### Patch Changes

- Updated dependencies []:
  - @ts-pf/client@1.1.2
  - @ts-pf/message@1.1.2
  - @ts-pf/protocol@1.1.2

## 1.1.1

### Patch Changes

- Updated dependencies []:
  - @ts-pf/client@1.1.1
  - @ts-pf/message@1.1.1
  - @ts-pf/protocol@1.1.1

## 1.1.0

### Patch Changes

- Updated dependencies []:
  - @ts-pf/client@1.1.0
  - @ts-pf/message@1.1.0
  - @ts-pf/protocol@1.1.0

## 1.0.2

### Patch Changes

- Updated dependencies []:
  - @ts-pf/client@1.0.2
  - @ts-pf/message@1.0.2
  - @ts-pf/protocol@1.0.2

## 1.0.1

### Patch Changes

- Updated dependencies []:
  - @ts-pf/client@1.0.1
  - @ts-pf/message@1.0.1
  - @ts-pf/protocol@1.0.1

## 1.0.0

### Major Changes

- [#72](https://github.com/crobinson42/ts-pf/pull/72) [`1d9c401`](https://github.com/crobinson42/ts-pf/commit/1d9c401c3298429a4f49edea751338b47f9c3224) Thanks [@crobinson42](https://github.com/crobinson42)! - ts-pf 1.0. Every `@ts-pf/*` package follows semver from this release: patches and minors never break correct code, and breaking changes wait for a major. All packages still release together on one version.
  
  **Install and update.** Internal `@ts-pf/*` dependencies are now caret ranges (`^1.0.0`) instead of exact pins. Within 1.x, `npm update`, Renovate or Dependabot keep one copy of each package, even when the packages update one at a time. Keep every `@ts-pf/*` package on the same major.
  
  **Breaking changes.** Most are renames or removals that a find-and-replace covers:
  
  | Package | Before | After |
  | --- | --- | --- |
  | `@ts-pf/http` (and every setup snippet) | `JSONCodec` | `JsonCodec` |
  | `@ts-pf/client-http` | `Interceptor` | `FetchInterceptor` |
  | `@ts-pf/mcp` (`./meta`) | `Effect` | `McpEffect` |
  | `@ts-pf/mcp` | `MapperOpts` | `MapperOptions` |
  | `@ts-pf/message` | `localFailure` (deprecated re-export) | import `localFailure` from `@ts-pf/protocol` |
  | `@ts-pf/contract` | `ContractBuilder` as a value | type only (`procedure` builds one) |
  | `@ts-pf/contract` | `assertContractRouter`, `isStandardSchema` | removed (undocumented internals) |
  | `@ts-pf/docs` | `tryToJsonSchema` | removed (use `toJsonSchema`) |
  | `@ts-pf/sse` | `SseCodec`, `SSE_CONTENT_TYPE` from `@ts-pf/sse` | import them from `@ts-pf/stream`; uninstall `@ts-pf/sse` (no longer published) |
  | `@ts-pf/server` | `MiddlewareFn<TCtx, TInput, TOutput>` | `MiddlewareFn<TCtx, TAdded, TInput, TOutput>`; a middleware must return `next()`'s result (spread it to change the value) |
  
  **Middleware narrows context.** `next({ context: { user } })` now types `user` for the middleware and handlers built after it: `const authed = impl.use(requireUser)`, then `authed.planet.create.handler(({ context }) => context.user.id)`. `$context<C>()` stays what adapters supply and what the router is branded with, so `FetchHandler`, `createLocalClient` and `impl.router()` checks are unchanged. Drop the optional placeholder keys (`user?: User`) and checking helpers you used to narrow in the handler. An added key may narrow an existing one but not change its type.
  
  **`@ts-pf/sse` is merged into `@ts-pf/stream`.** `SseCodec` and `SSE_CONTENT_TYPE` are exports of `@ts-pf/stream`; `@ts-pf/sse` is no longer published.
  
  **Peer ranges are capped at the tested major:** `astro >=7.0.0 <8`, `mvc-kit >=4.9.0 <5`, `swr >=2.2.0 <3`. Support for a new peer major ships as a ts-pf minor after testing.
  
  Exports tagged `@internal` are shared between ts-pf packages and make no promise to consumers: `@ts-pf/message` `resolveBackpressure`, `DrainWaiter`, `Backpressure`, `DrainOutcome` and `frameByteLength`, and `@ts-pf/server` `isImplementedProcedure`. Do not import them.

### Patch Changes

- Updated dependencies [[`1d9c401`](https://github.com/crobinson42/ts-pf/commit/1d9c401c3298429a4f49edea751338b47f9c3224)]:
  - @ts-pf/client@1.0.0
  - @ts-pf/message@1.0.0
  - @ts-pf/protocol@1.0.0

## 0.7.0

### Patch Changes

- Updated dependencies []:
  - @ts-pf/client@0.7.0
  - @ts-pf/message@0.7.0
  - @ts-pf/protocol@0.7.0

## 0.6.1

### Patch Changes

- Updated dependencies []:
  - @ts-pf/client@0.6.1
  - @ts-pf/message@0.6.1
  - @ts-pf/protocol@0.6.1

## 0.6.0

### Patch Changes

- Updated dependencies []:
  - @ts-pf/client@0.6.0
  - @ts-pf/message@0.6.0
  - @ts-pf/protocol@0.6.0

## 0.5.2

### Patch Changes

- Updated dependencies []:
  - @ts-pf/client@0.5.2
  - @ts-pf/message@0.5.2
  - @ts-pf/protocol@0.5.2

## 0.5.1

### Patch Changes

- Updated dependencies [[`6fca318`](https://github.com/crobinson42/ts-pf/commit/6fca3182b414f0223dd7d58b2d8f97f048692ce2)]:
  - @ts-pf/protocol@0.5.1
  - @ts-pf/client@0.5.1
  - @ts-pf/message@0.5.1

## 0.5.0

### Patch Changes

- [#59](https://github.com/crobinson42/ts-pf/pull/59) [`bc61a88`](https://github.com/crobinson42/ts-pf/commit/bc61a888007ac05b5af65e514c1d8f24f3a9fed6) Thanks [@crobinson42](https://github.com/crobinson42)! - A server can now say why it refused a connection. When the per-connection context factory (`onHello`) throws a `PFError`, the `hello-error` carries that error's `code`, `message`, and `data`, the same mapping as a handler's error (`toWireError`), and every call on the client's link rejects with it — for example `UNAUTHORIZED` for a missing or expired credential. Any other throw still sends the fixed `INTERNAL` / `Internal server error`, with no message or stack. If you already throw a `PFError` from a context factory, its message now reaches the client. In `@ts-pf/message-server`, `HandlerOptions.onError` now sees only non-`PFError` throws from the context factory, as it already did for handlers.
  
  `WebSocketLike.close` takes an optional `reason` (`close(code?, reason?)`; browser `WebSocket` and npm `ws` both fit). The handle `WsHandler.bind()` returns has `close(code?, reason?)`: it closes the socket with that code (default `1000`) and reason before tearing down the session, so an application close code such as `4401` is what the peer's socket receives (the client's calls still fail with a local `Connection closed`; read the code from the socket's own `close` event). Previously the session closed the socket with `1000` first. The message READMEs and skills document the `meta.authorization` convention for credentials and the 4400–4499 close-code range.

- [#59](https://github.com/crobinson42/ts-pf/pull/59) [`cdf1f66`](https://github.com/crobinson42/ts-pf/commit/cdf1f66d71cf7c0a726fc44743cc4e0411307798) Thanks [@crobinson42](https://github.com/crobinson42)! - Every published `@ts-pf/*` package now releases together on one version (a Changesets `fixed` group), starting with this release; that is why this package's version jumps. Keep all `@ts-pf/*` dependencies on the same version and update them together in one install command: internal dependencies are exact pins, so a mixed set installs duplicate copies of shared packages such as `@ts-pf/protocol`.

- [#59](https://github.com/crobinson42/ts-pf/pull/59) [`09140cd`](https://github.com/crobinson42/ts-pf/commit/09140cd8c927d04953479f9f56f3449b3a30459c) Thanks [@crobinson42](https://github.com/crobinson42)! - Server and catalog DX improvements.
  
  - `@ts-pf/server`: add `mapStreamErrors(value, fn)`. Wraps an async iterable so a throw during iteration is replaced by `fn(error)`, and returns any other value unchanged, so one `.use()` middleware can map domain errors to declared codes for unary and stream procedures alike (`return mapStreamErrors(await next(), mapError)`). Mapped errors still get the declared-error `data` check. The README and skill also document that middleware `next()` must be called at most once (use a `CallInterceptor` for retries), that the handler `signal` may be absent for in-process callers, and an auth-middleware-plus-narrowing-helper pattern for context keys middleware adds.
  - `@ts-pf/docs`: `docs('…')` is shorthand for `docs({ description: '…' })`. `catalog(contract, { requireDescription: true })` throws an error listing every catalog procedure without a `docs()` description or summary (default `false`).
  - `@ts-pf/server-http`: document that a `HandlerPlugin.onRequest` that throws a `PFError` is answered through the normal error path, e.g. `NOT_FOUND` for a procedure that should not be served over HTTP.
  - `@ts-pf/message-client`: the skill notes that a drain stall is always `INTERNAL` with a fixed message, distinct from app-defined error codes.
  - `@ts-pf/contract`: the hub skill shows the `docs('…')` shorthand.

- [#59](https://github.com/crobinson42/ts-pf/pull/59) [`3a4c65b`](https://github.com/crobinson42/ts-pf/commit/3a4c65bb4eb2e75fc2c8f2cea08c1bd044423d69) Thanks [@crobinson42](https://github.com/crobinson42)! - npm `ws` 8.x sockets now type-check as `WebSocketLike` with no cast, so a `ws` server socket binds to `WsHandler` and the `ws` client class is accepted as `WsLink`'s `WebSocket` option. The listener event shape gained an optional `type`; browser `WebSocket` stays assignable. The `@ts-pf/message-server` docs add a recipe for serving `WsHandler` from a `node:http` server with npm `ws` (`noServer` + `handleUpgrade`); the app still owns listen and upgrade.
- Updated dependencies [[`bc61a88`](https://github.com/crobinson42/ts-pf/commit/bc61a888007ac05b5af65e514c1d8f24f3a9fed6), [`cdf1f66`](https://github.com/crobinson42/ts-pf/commit/cdf1f66d71cf7c0a726fc44743cc4e0411307798), [`26d42ca`](https://github.com/crobinson42/ts-pf/commit/26d42ca895f73451d81f6198f659acf8fcb0e7ee), [`a603b5c`](https://github.com/crobinson42/ts-pf/commit/a603b5cfec1d52d385d5fa7eab098d9415cb90dd), [`d772f61`](https://github.com/crobinson42/ts-pf/commit/d772f61b4c8c27b134c3f7185498bb94964d8b3e), [`675edb7`](https://github.com/crobinson42/ts-pf/commit/675edb75df8e400dfc70474b60989b59ff464375), [`e32afd5`](https://github.com/crobinson42/ts-pf/commit/e32afd5c369fea7e9e3b2a7b772546ab134df26c), [`3a4c65b`](https://github.com/crobinson42/ts-pf/commit/3a4c65bb4eb2e75fc2c8f2cea08c1bd044423d69)]:
  - @ts-pf/message@0.5.0
  - @ts-pf/client@0.5.0
  - @ts-pf/protocol@0.5.0

## 0.2.4

### Patch Changes

- Updated dependencies []:
  - @ts-pf/client@0.2.4

## 0.2.3

### Patch Changes

- Updated dependencies [[`d061b89`](https://github.com/crobinson42/ts-pf/commit/d061b89e4819a3f39ca8fd7bbc33f0fd8ff3aee3)]:
  - @ts-pf/protocol@0.2.2
  - @ts-pf/client@0.2.3
  - @ts-pf/message@0.2.2

## 0.2.2

### Patch Changes

- [#26](https://github.com/crobinson42/ts-pf/pull/26) [`0189e86`](https://github.com/crobinson42/ts-pf/commit/0189e865c581dc962cbe2f77d7bf3e5423178a01) Thanks [@crobinson42](https://github.com/crobinson42)! - Quote consumer skill `description` front matter so `npx skills experimental_sync` can install the skills. An unquoted `Triggers:` is invalid YAML, and the installer skipped every published skill.
- Updated dependencies [[`491a8c1`](https://github.com/crobinson42/ts-pf/commit/491a8c1146309caf305c8bc62c874e3a7aba3a05), [`0189e86`](https://github.com/crobinson42/ts-pf/commit/0189e865c581dc962cbe2f77d7bf3e5423178a01)]:
  - @ts-pf/client@0.2.2
  - @ts-pf/message@0.2.1
  - @ts-pf/protocol@0.2.1

## 0.2.1

### Patch Changes

- Updated dependencies []:
  - @ts-pf/client@0.2.1

## 0.2.0

### Minor Changes

- [#5](https://github.com/crobinson42/ts-pf/pull/5) [`ef951ce`](https://github.com/crobinson42/ts-pf/commit/ef951ce880af2703bbc490131827268ba89a89d5) Thanks [@crobinson42](https://github.com/crobinson42)! - Slow-peer protection on message transports, on by default. No frame changes.

  **`@ts-pf/message`.** `Duplex.send` is now `void | Promise<void>`: a promise means the pipe is above its write high-water mark and the sender must not pull the next item of that stream until it resolves (it must settle on close; a rejection closes the session). `Duplex` gains optional `pause()` / `resume()`. `createStdioDuplex` returns a drain promise when `output.write()` is refused and pauses / resumes the `Readable`; `createWsDuplex(socket, { highWaterMark })` returns one while `socket.bufferedAmount` (new optional member of `WebSocketLike`, with optional `pause` / `resume`) is over the mark, polled every 10 ms, and caps the `CONNECTING` queue the same way; `createPortDuplex` reports nothing (a `MessagePort` has no buffer signal); `createMemoryDuplex({ highWaterMark })` simulates a slow peer for tests and stays synchronous without the option. `MessageSession.send` stays synchronous and returns that promise as `SendResult.drained`; `onFrame` now receives `(frame, size)` where `size` is the frame text length. `createPushQueue({ highWaterMark, onPause, onResume })` bounds the queue (`push(value, size?)`; `onPause` once above the mark, `onResume` once drained to half or on `end` / `fail`; nothing is dropped). New public types: `BackpressureOptions`, `StallInfo`, `PushQueueOptions` (`resolveBackpressure`, `Backpressure`, `DrainWaiter`, `DrainOutcome` are exported `@internal` for the two bindings). Third-party duplexes keep compiling.

  **`@ts-pf/message-server`.** New `HandlerOptions.backpressure?: BackpressureOptions` on every handler, defaults `{ highWaterMark: 1 MiB, drainTimeout: 30_000 }` with an `onStall` that logs one `console.warn` on `aborted` only (a `paused` is delivered to a custom hook but is normal flow control and not logged; a throwing `onStall` is swallowed and never changes the call); `Infinity` disables the bounds, `0` disables the timeout, `false` silences the log; a bad value is a `TypeError` naming the option from the constructor. Before: an output stream's generator ran to completion at full speed no matter how slowly the client read, every frame piled up in the socket or the client's queue (measured +28 MB heap / +150 MB RSS for a 100k-item stream to a stalled consumer), and a late client `break` found nothing left to cancel. Now: the generator is parked at its `yield` while the duplex is over the mark, `onStall({ path, id, action: 'paused', waitedMs: 0 })` fires once per call, and if the client still has not drained after `drainTimeout` that call is aborted — the handler's `signal` fires, the iterator's `return()` runs once, its remaining frames are dropped, `onStall({ action: 'aborted' })` fires, and the client receives a terminal `result` error `INTERNAL` / `Peer did not drain within 30000 ms` if the socket still accepts it. The connection and its other calls continue; `onError` is not invoked (it is not a handler failure). Input streams: a `stream: true` call's `in-item` queue is bounded by the same mark and the handler pauses reading the duplex (connection-wide) until the handler catches up, where the pipe can pause (stdio, npm `ws` 8.x, which exposes `bufferedAmount` / `pause()` / `resume()` and is therefore bounded in both directions; non-`ws` server sockets report but cannot pause). `BackpressureOptions` / `StallInfo` are re-exported as types.

  **`@ts-pf/message-client`.** New `LinkOptions.backpressure?: BackpressureOptions`, same shape and defaults, validated in every link constructor (`WsLink` included). Before: an `AsyncIterable` input was pumped as fast as the iterator yielded. Now: the pump is parked while the duplex is over the mark, and after `drainTimeout` the call fails locally (`isLocalFailure`, `Peer did not drain within 30000 ms`), a `cancel` is sent if the socket accepts it, and the input iterator's `return()` runs once. Output streams you read are bounded by the same mark and pause reads (connection-wide) while your consumer lags, where the pipe can pause; a server that gives up on a slow reader ends the stream with the `INTERNAL` drain error after the items already buffered. On `MessagePort` nothing changes: it cannot report or pause, so the bound there rests on the peer (a credit-window frame is the v2 answer).

- [#5](https://github.com/crobinson42/ts-pf/pull/5) [`019db0d`](https://github.com/crobinson42/ts-pf/commit/019db0d57c1f75d065fd09272c1ed70319397720) Thanks [@crobinson42](https://github.com/crobinson42)! - New `DuplexLink`: `new DuplexLink({ duplex, ...LinkOptions })` implements `Link` over any `Duplex` from `@ts-pf/message`, so a third-party pipe (Electron IPC, a Chrome runtime port, WebTransport, a Unix socket) is a ~60-line duplex adapter instead of a rewrite of the multiplexer. It takes the same `LinkOptions` as `PortLink` (`meta`, `maxFrameBytes`, `helloTimeoutMs`) and has the same `close()`, which closes the duplex. `PortLink`, `WsLink`, and `StdioLink` are now thin wrappers over it; their public shapes and wire behaviour are unchanged.

  Internal: the per-connection multiplexer is split into `DuplexLink` (session, id allocation, frame routing) and a per-id `ClientCall` state object. No frame or ordering changed.

### Patch Changes

- [#5](https://github.com/crobinson42/ts-pf/pull/5) [`913b537`](https://github.com/crobinson42/ts-pf/commit/913b537ec8ef3f37720bd9312e4e4a836892b8b5) Thanks [@crobinson42](https://github.com/crobinson42)! - Docs only. READMEs that did not name every symbol in their skill's `## API` section gain a matching `API` list (`check:skills` now asserts it), and every fenced `ts` block in READMEs and skills now type-checks against `dist` (`check:snippets`): missing `procedure` / `z` / `catalog` / `spawn` / `FetchHandler` imports were added, Node-resolved relative imports carry `.js`, the server skill implements the whole example contract, and prose fragments are marked `no-check`.

- [#5](https://github.com/crobinson42/ts-pf/pull/5) [`d052cbd`](https://github.com/crobinson42/ts-pf/commit/d052cbdf650fa2a2d2dccbf3387b7184d57184fb) Thanks [@crobinson42](https://github.com/crobinson42)! - Declare `engines.node >=22` and ship the MIT `LICENSE` file in the tarball.

- [#5](https://github.com/crobinson42/ts-pf/pull/5) [`c81a8f8`](https://github.com/crobinson42/ts-pf/commit/c81a8f85e50aba6d1bfc1fafa4ebe0eb096e9cfd) Thanks [@crobinson42](https://github.com/crobinson42)! - `@ts-pf/message` exports `createPushQueue()` / `PushQueue<T>`: the push-to-`AsyncIterable` queue both message adapters use to turn frames into a stream (`push(value)`, one-shot `end()` or `fail(error)`, one pending `next()` at a time). Custom `Duplex` bindings can use the same primitive. `localFailure` is still re-exported for compatibility but is now `@deprecated` — import it from `@ts-pf/protocol`.

  `@ts-pf/message-server` and `@ts-pf/message-client`: no wire or API change. Both drop their private (and drifted) `push-queue.ts` copies for the shared one. `@ts-pf/message-client` now depends on `@ts-pf/protocol` directly (as `message-server` already did) and uses its `isPFError`, `localFailure`, and `isAsyncIterable` instead of a duck-typed `PFError` check and a local predicate copy. One edge tightens: when a streamed-input iterator throws, a real `PFError` still passes through unchanged, but a plain `Error` that merely carried `code` / `status` fields used to be rejected as-is and is now a `localFailure` with it as `cause`, like any other throw.

- [#5](https://github.com/crobinson42/ts-pf/pull/5) [`3268bc4`](https://github.com/crobinson42/ts-pf/commit/3268bc4b3cb5b94ceb8e8cb6473b0d7785911b8d) Thanks [@crobinson42](https://github.com/crobinson42)! - `status` on errors is now honest: it is optional transport metadata with no default, set only where a transport really has one.

  **Type change (may stop existing code compiling).** `PFError.status` and `PFErrorInit.status` are `number | undefined` (`@ts-pf/protocol`), and every `ClientError` variant — so `asResult(...).error.status` too — is `status?: number` (`@ts-pf/contract`, surfaced through `@ts-pf/client`). Code that used `status` as a plain number (`err.status.toFixed()`, `err.status >= 500`, passing it to a `number` parameter) needs `?? 400` or a guard. Code that compares `err.status === 404` still compiles but was already only right over HTTP; switch on `err.code` instead.

  **Runtime values per transport, before → after:**

  | Transport                                                                                                                    | before               | after                           |
  | ---------------------------------------------------------------------------------------------------------------------------- | -------------------- | ------------------------------- |
  | HTTP unary failure (`FetchLink`)                                                                                             | HTTP response status | unchanged: HTTP response status |
  | HTTP after a stream started (`StreamCodec` JSONL line, `SseCodec` `event: error`, `Stream truncated`, `Invalid error event`) | `200`                | `undefined`                     |
  | WebSocket / stdio / MessagePort (`errorFromEnvelope`)                                                                        | `400`                | `undefined`                     |
  | Local failure (`localFailure`)                                                                                               | `0` + `local: true`  | unchanged                       |
  | In-process (`createLocalClient`, `errors.CODE()` with no declared `status`)                                                  | `400`                | `undefined`                     |
  | In-process, declared `{ status: 404 }`                                                                                       | `404`                | unchanged                       |
  | `new PFError({ code })` with no `status`                                                                                     | `400`                | `undefined`                     |

  **Server-side HTTP responses are unchanged.** `httpStatus()` in `@ts-pf/http` now owns the HTTP default: protocol codes map to `PROTOCOL_HTTP_STATUS`, any other code uses `error.status ?? 400`. A declared error with `status: 404` is still HTTP 404; a declared error with no `status` is still HTTP 400. `httpStatus()` no longer special-cases `local: true` (it returned `0`, which is not a valid `Response.status`; a server never sees a local failure, and one would now map to `INTERNAL` → 500). `createErrorFactory` stamps a declared `ErrorDef.status` and nothing when the definition omits one. `toJSON()` and the wire envelope are unchanged: `{ code, message, data? }`, never `status`.

  **`@ts-pf/mvc-kit`:** mvc-kit classifies a thrown value by `code` only when `status` is a finite number, so `bindClient` now hands mvc-kit a copy of the `PFError` with `status: 400` whenever the transport did not carry one (message links, mid-stream failures, declared errors without `status`). `errorCode` stays the `PFError.code` on every `Link`; the original error is not mutated, and HTTP failures and `localFailure` (`status: 0`) pass through as-is. `bindClient` calls therefore return a chained promise rather than the link's own promise object.

- [#5](https://github.com/crobinson42/ts-pf/pull/5) [`025c1c4`](https://github.com/crobinson42/ts-pf/commit/025c1c47ca5ec7484e2c3d388278c5fe8380c6e6) Thanks [@crobinson42](https://github.com/crobinson42)! - Internal refactor, no behaviour change: the "unknown throw becomes `INTERNAL`" mapping and the "is this a stream" predicate now come from `@ts-pf/protocol` (`toWireError`, `isAsyncIterable`) instead of a private copy in each package.

  - `@ts-pf/server-http` (`FetchHandler` error response), `@ts-pf/message-server` (`result` frames), `@ts-pf/stream` and `@ts-pf/sse` (in-band failure lines) encode failures with `toWireError`. The bytes on the wire are identical: `PFError` → `{ code, message, data? }`, anything else → `{ code: 'INTERNAL', message: 'Internal server error' }`. `onError` hooks and the default log still receive the original thrown value; HTTP status still comes from `httpStatus()`.
  - `@ts-pf/client` (`RetryPlugin`, `DedupePlugin`, `CachePlugin`) and `@ts-pf/server` (`DedupePlugin`, the `runProcedure` output wrap) use protocol `isAsyncIterable`. `@ts-pf/stream`, `@ts-pf/sse`, and `@ts-pf/message-server` compose it with the same `ReadableStream` exclusion they had before (a local `isItemStream`), so a `ReadableStream` is still a plain value, not a stream of items. `@ts-pf/swr` does not depend on `@ts-pf/protocol` and keeps a local copy (comment only). `@ts-pf/message-client` now depends on `@ts-pf/protocol` and composes the same `isItemStream` (see its own entry).

- Updated dependencies [[`d3498b5`](https://github.com/crobinson42/ts-pf/commit/d3498b57ed2d48b159b80f3c952e33a5824af77c), [`f75393d`](https://github.com/crobinson42/ts-pf/commit/f75393d25ee6e1cfc4473b2a06fe50921d423d4c), [`913b537`](https://github.com/crobinson42/ts-pf/commit/913b537ec8ef3f37720bd9312e4e4a836892b8b5), [`d052cbd`](https://github.com/crobinson42/ts-pf/commit/d052cbdf650fa2a2d2dccbf3387b7184d57184fb), [`ef951ce`](https://github.com/crobinson42/ts-pf/commit/ef951ce880af2703bbc490131827268ba89a89d5), [`fb03a52`](https://github.com/crobinson42/ts-pf/commit/fb03a52ac4e8d520cd6b30c24331af8069de9cd5), [`c81a8f8`](https://github.com/crobinson42/ts-pf/commit/c81a8f85e50aba6d1bfc1fafa4ebe0eb096e9cfd), [`5e5a998`](https://github.com/crobinson42/ts-pf/commit/5e5a99848231e36d8bfa1ef57db9169aee6d9750), [`fb03a52`](https://github.com/crobinson42/ts-pf/commit/fb03a52ac4e8d520cd6b30c24331af8069de9cd5), [`025c1c4`](https://github.com/crobinson42/ts-pf/commit/025c1c47ca5ec7484e2c3d388278c5fe8380c6e6), [`53aaa5a`](https://github.com/crobinson42/ts-pf/commit/53aaa5a33ffee876b237ef6a85744c99cd4aa7d1), [`3268bc4`](https://github.com/crobinson42/ts-pf/commit/3268bc4b3cb5b94ceb8e8cb6473b0d7785911b8d), [`025c1c4`](https://github.com/crobinson42/ts-pf/commit/025c1c47ca5ec7484e2c3d388278c5fe8380c6e6)]:
  - @ts-pf/client@0.2.0
  - @ts-pf/message@0.2.0
  - @ts-pf/protocol@0.2.0

## 0.1.5

### Patch Changes

- @ts-pf/client@0.1.5

## 0.1.4

### Patch Changes

- @ts-pf/client@0.1.4
- @ts-pf/message@0.1.2

## 0.1.3

### Patch Changes

- @ts-pf/client@0.1.3

## 0.1.2

### Patch Changes

- 92c5262: Point package `exports` at `dist`. npm does not rewrite `publishConfig.exports`, so published tarballs previously resolved to missing `src/` files.
- Updated dependencies [92c5262]
  - @ts-pf/client@0.1.2
  - @ts-pf/message@0.1.1

## 0.1.1

### Patch Changes

- @ts-pf/client@0.1.1

## 0.1.0

### Patch Changes

- First stable `0.1.0` release. Exit Changesets pre mode and publish to the npm `latest` dist-tag.
- Updated dependencies
  - @ts-pf/client@0.1.0
  - @ts-pf/message@0.1.0

## 0.1.0-beta.2

### Patch Changes

- e85f033: Add npm `keywords` on every published package so the family is discoverable (typescript, rpc, typesafe, contract-first) with per-package terms for the pipe or adapter.
- Updated dependencies [e85f033]
  - @ts-pf/client@0.1.0-beta.2
  - @ts-pf/message@0.1.0-beta.2

## 0.1.0-beta.1

### Patch Changes

- Publish from GitHub Actions with npm trusted publishing (OIDC). No `NPM_TOKEN`.
- Updated dependencies
  - @ts-pf/client@0.1.0-beta.1
  - @ts-pf/message@0.1.0-beta.1

## 0.1.0-beta.0

### Minor Changes

- 5ffff32: First public beta of the `@ts-pf` packages. Contract-first TypeScript RPC: one procedure model, Fetch and message adapters, and opt-in file, stream, SSE, docs, OpenAPI, codegen, SWR, and mvc-kit packages.

### Patch Changes

- 5ffff32: Ship a consumer agent skill with each package (`skills/ts-pf-<name>/SKILL.md`, plus hub `ts-pf-app` on `@ts-pf/contract`). After install or `npm update`: `npx skills experimental_sync -y`. Skills version with the package. Do not put this on a library `postinstall`.
- Updated dependencies [5ffff32]
- Updated dependencies [5ffff32]
  - @ts-pf/client@0.1.0-beta.0
  - @ts-pf/message@0.1.0-beta.0
