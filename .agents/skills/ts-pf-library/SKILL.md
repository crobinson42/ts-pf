---
name: ts-pf-library
description: Use when implementing, reviewing, refactoring, or extending the ts-pf library — @ts-pf/contract, protocol, server, client, http, server-http, client-http, file, stream, sse, docs, openapi, codegen, message, message-server, message-client, swr, mvc-kit, astro, or mcp; procedure/router builders; FetchHandler; createClient; schema adapters; middleware; JSON RPC; MultipartCodec; StreamCodec; SseCodec; catalog()/docs(); openapi(); emit()/emitFiles()/catalogHash()/diffCatalog(); PortHandler/WsHandler/StdioHandler/DuplexHandler; PortLink/WsLink/StdioLink/DuplexLink; createSwr; bindClient; createAstroHandler; createToolkit/bindTools/createMcpFactory (MCP); CallInterceptor; CallPlugin; intercept(); RetryPlugin; DedupePlugin; CachePlugin; Fetch vs call interceptors.
metadata:
  internal: true
---

# ts-pf-library

Follow [`.agents/rules.md`](../../rules.md) for locks and public names. This skill is the architecture map and the "how to change it" guide. Consumer usage docs live in `packages/<pkg>/agent/<pkg>.md` (entry file: `packages/contract/agent/ts-pf.md`; index: `skills/README.md`); consumers read them from `node_modules/@ts-pf/<pkg>/agent/`. Do not publish this file. Never a library `postinstall`. Do not add a published `@ts-pf/skills` package.

Wire format: `packages/protocol/PROTOCOL.md`. DX overview: `README.md`.

**This procedure model, any pipe.** The port is `runProcedure` / `Link.call`. Fetch is an adapter.

## File map

```
examples/
  README.md           learning path; `npm test` (turbo, builds first) or `npm run build && npm run test:root` (root vitest.config.ts projects)
  hello/              contract, implementer, FetchHandler, FetchLink, createClient; src/serve.ts = example-local node:http bridge for `npm run dev` (not an adapter)
  codegen/            split-repo emit(catalog) → createClient<Contract>; scripts/generate.mjs refreshes catalog.json + contract.d.ts
  message/            PortHandler + PortLink over MessageChannel
  stream/             StreamCodec + stream()
  plugins/            CallPlugin / CallInterceptor; first-party retry/cache/dedupe; local TimeoutPlugin / AuditPlugin; CORSPlugin is HTTP-only; userland GetBridgePlugin + getInterceptor (cacheable GET reads)
  mcp/                @ts-pf/mcp: toolkit + toolset + split host + $coverage + bindTools + createMcpFactory; smoke test drives the v2 Client over HTTP (createMcpHandler) and stdio (serveStdio + InMemoryTransport), versionNegotiation auto and legacy; vector-search.test.ts: hybridSearch with a toy embed
scripts/check-skills.mjs
scripts/check-deps.mjs                   @ts-pf/* DAG allow-list (mirrors rules.md "Packages"); package.json + src/tests imports; cycles
scripts/check-exports.mjs
scripts/check-snippets.mjs                tsc over fenced ```ts in README.md, docs/**/*.md, packages/*/README.md, packages/*/agent/**/*.md, example READMEs against dist (flags: `no-check`, `bundler`)
scripts/bench.mjs                        `npm run bench`: ops/s for local / Fetch / MessagePort unary, declared error, and 2000-item streams (relative numbers; run before and after hot-path changes, see CONTRIBUTING "Benchmarks")
docs/                                    human guides (tutorial, concepts, errors, evolution, other-languages, testing, coming-from); site/ copies these
site/                                    Starlight docs site (`@ts-pf/site`, private). Not `packages/docs`. Generated from READMEs + `docs/` + `packages/protocol/PROTOCOL.md`; GitHub Pages `/ts-pf`
skills/README.md                         consumer agent-doc index (not published)
packages/*/agent/<pkg>.md              consumer usage (entry file agent/ts-pf.md on contract; stub skill skills/ts-pf/)
packages/{contract,server,client}/tests/*.test-d.ts   type tests (expectTypeOf + @ts-expect-error); Vitest typecheck + tsc --noEmit
packages/{server-http,message-server,astro}/tests/*.test-d.ts   context-inference type tests; tsc --noEmit only (no Vitest typecheck there)
packages/{message-server,message-client}/tests/ws*.test-d.ts   npm `ws` 8 sockets / client class fit WebSocketLike / WsLink with no cast (@types/ws devDependency, type fixture only); tsc --noEmit only
packages/mcp/tests/toolkit.test-d.ts     toolkit / all() inject / tags / hidden / names / coverage / binding type tests; tsc --noEmit only
packages/openapi/tests/options.test-d.ts OpenAPIOptions profile literals (accepted / @ts-expect-error rejected); tsc --noEmit only
packages/openapi/tests/fixtures/         golden documents: app-contract.openapi.json (default, must not change), app-contract.codegen.openapi.json (profile: 'codegen', codegenAppContract; canonical, so keys sorted)
packages/mcp/bench/gen.mjs               400-procedure type-cost fixture (`npm run bench:types -w @ts-pf/mcp`; manual, not in verify)
packages/contract/src/
  builder.ts          procedure singleton, router()
  procedure.ts        ContractProcedure brand (6th param TExpand, default never)
  expand.ts           Expansion (hand-writable), ExpandResult / ExpandedOutput (exported: a declaration generic in the list names them; wide minus expanded; `at` walk), ExpandCheck ('~error' messages for .expand())
  router.ts           nested-object brand + walk
  schema.ts           validateSchema dispatch
  typebox-static.ts   structural Static (no typebox import; optional peer stays optional in published types)
  adapters/           standard-schema (toValidationIssues: Standard Schema issues → ValidationIssue[], exported), typebox
  errors.ts           ErrorDef, ErrorMap, InferErrorData
  infer.ts            InferContractProcedure / IsContractProcedure (the one builder-or-ContractProcedure match; `[X] extends [never]`, never `X extends never`), InferContract*, InferContractErrors, ClientError, ContractClient, ContractResultPromise, CallOptions, ContractProtocolErrorCode (hand-written duplicate of the protocol set; no protocol import) ProcedureClient (4th param X: an expanding call generic in a const tuple; checks on input `I` are tuple-wrapped, never bare `I extends void`, so a union input stays one parameter; an input accepting `undefined` may be omitted; swr `key` follows the same rule), InferExpandedOutput, InferExpansionKeys.
packages/protocol/src/
  error.ts            PFError (status? with no default; cause?; local?; toJSON omits status/cause/local; non-enumerable Symbol.for('ts-pf.PFError') brand on the prototype, never per instance), isPFError (instanceof, then the brand — holds across two copies of protocol; never raw instanceof PFError elsewhere), localFailure (status 0 + local), ProtocolErrorCode (closed set; source of truth)
  envelope.ts         RpcRequest/Response, PROTOCOL_MAJOR (1 as const) → PROTOCOL_VERSION ('1'), PFResultPromise
  wire-error.ts       toWireError (PFError → toJSON; unknown throw → fixed INTERNAL "Internal server error", no leak) — the only copy of that mapping
  is-unexpected-error.ts isUnexpectedError (non-PFError or INTERNAL PFError; no cause unwrapping) — the FetchHandler / mcp default-log filter, exported for custom onError
  is-async-iterable.ts isAsyncIterable (object or function with a Symbol.asyncIterator function; ReadableStream is NOT excluded — wire sites compose a local isItemStream)
  defined.ts          defined(obj) / Defined<T> — copy without undefined-valued keys, typed optional; `{ ...required, ...defined({ signal }) }` replaces `...(x ? { x } : {})` at cold option boundaries (astro client construction). Per-call hot paths (server runtime / call-interceptor / events / error-factory / caller, client events / call-interceptor / client) do not call it: they build the object with its required keys and assign each optional key only when present (same `exactOptionalPropertyTypes` outcome, no per-call copy; `npm run bench` guards it)
  conformance.ts      `./conformance` entry: httpConformance / httpStreamConformance / wsConformance = the conformance/*.json fixtures imported `with { type: 'json' }` (why protocol's tsconfigs set module Node20 + resolveJsonModule) and cast to their types (ConformanceFile, HttpCase, WsCase, …); types only, no validation
packages/protocol/conformance/
  README.md           language-neutral runner spec (replay rules, expect kinds, id binding, reporting); not a docs-site page
  http.json           unary JSON: request the client must send + response to classify (success / error / transport-failure / version-mismatch)
  http-stream.json    application/jsonl responses (items, then eof / error / transport-failure)
  ws.json             WebSocket frame scripts from the client's side (send / receive / receiveText / receiveBinary / serverClose / call / abort / expect); also stdio / MessagePort minus binary + close codes
                      Each file: `protocol` = PROTOCOL_MAJOR, `revision` = PROTOCOL.md title (tests/conformance.test.ts; also unique ids, cited sections exist). Replayed by client-http / stream / message-client tests/conformance.test.ts
packages/http/src/
  rpc.ts              PROTOCOL_HEADER, RpcCodec (optional `streams` capability flag: true = encodes AsyncIterable output as a ReadableStream and decodes AsyncIterable input, false = cannot, undefined = unknown), RpcEncodedBody, RpcBodySource; RpcEncodedText + EnvelopeTextCodec (the `inner` role of the wrapping codecs: an RpcCodec whose encoded bodies are strings)
  codec.ts            JsonCodec implements EnvelopeTextCodec (`streams: false`; envelope object with keys but no `input` → BAD_REQUEST; wrapping codecs inherit it)
  content-type.ts     mimeType (media type, lower-cased, no params) / isJsonContentType (application/json or no header)
  body-source.ts      jsonBodySource(text) — an RpcBodySource over one in-memory envelope (multipart `rpc` part, JSONL line, SSE data)
  path.ts             join/parse procedure URL path
  http-status.ts      httpStatus / PROTOCOL_HTTP_STATUS (code → status; keys must equal ProtocolErrorCode; else error.status ?? 400 — the only HTTP default)
packages/server/src/
  implement.ts        createImplementer: createNode dispatches to createRouterNode (immutable; use()/useAfter()/$context() return a fresh node) + createProcedureNode (short-lived builder; use()/useAfter() mutate its own arrays, handler() seals); Implementer.router is <I>(impl: I & RouterImplCheck<T, TCtx, I>) → ImplementedRouter<T, TCtx>; Implementer<T, TCtx, TCurrent> / ProcedureBuilder<…, TContract, TCurrent>: TCtx brands, TCurrent is what middleware and handlers see; use()/useAfter() infer TAdded from the middleware's return and continue with MergeContext<TCurrent, TAdded> (impl.middleware() fits impl.use() and a procedure use(); useAfter() is typed per procedure); applyInherited's prependChain skips a level chain the procedure already starts with, so authed.router({ x: authed.x.handler() }) runs the middleware once
  error-factory.ts    createErrorFactory (memoized per `ErrorMap` in a WeakMap; the shared factory is `Object.freeze`d; stamps a declared ErrorDef.status only; no 400 default), finalizeDeclaredError (internal; not exported; fills a declared ErrorDef.status on a thrown declared-code PFError whose status is unset — a copy keeping cause (not the stack: reading `.stack` is costly), never message; invalid declared data → INTERNAL with the original error as `cause`)
  validation-error.ts validationError(issues) — the input-check VALIDATION PFError (`Validation failed`, data { issues }, no status); runProcedure and mcp call.ts use it
  runtime.ts          runProcedure (output-schema INTERNAL carries the issues as `cause`), lookupProcedure (Object.hasOwn per segment), HandlerFn.signal (optional on purpose; DECISIONS "Handler `signal` stays optional"), RunProcedureOptions.interceptors, ProcedureValidation; ImplementedProcedure<TContract, TCtx> / ImplementedRouter<T, TCtx> phantom brands (ContractShape = contract InferContractProcedure minus meta, RouterImpl, MissingProcedures / UnexpectedKeys / PresentProcedures → RouterImplCheck; IsContractProcedure is contract's)
  caller.ts           createLocalClient (context typed from the router brand via NoInfer; optional interceptors/plugins/validation; run options built once per client, only `signal` added per call)
  meta.ts             getProcedureMeta / ProcedureMeta (the one reader of contract['~pf'].meta for an implemented procedure; runtime.ts reads it once per call; server-http onProcedure uses it)
  middleware.ts       MiddlewareFn<TCtx, TAdded, TInput, TOutput> (opts { context, input, next, errors, path, meta }), NextFn<TCtx, TInput, TOutput> (generic TAdded; context may narrow, not retype, a TCtx key; NoInfer on the result's TAdded), MiddlewareResult (phantom brand; the output at runtime), MergeContext, ErrorFactory (handler typed; middleware loose)
  map-stream-errors.ts mapStreamErrors(value, fn) — hand-written AsyncIterable wrapper (not an async generator: return() before the first next() must reach the source; forwarded once); a throw from next() becomes fn(error); non-iterables returned as is
  call-interceptor.ts CallInterceptor (`runCallInterceptors` not exported)
  plugin.ts           CallPlugin, applyPlugins
  events.ts           onStart / onSuccess / onError / onFinish
  dedupe-plugin.ts    DedupePlugin (in-flight; pass `key` to restrict to reads)
packages/server-http/src/
  handler.ts          FetchHandler (TCtx inferred from app's context brand, ImplementedRouter<unknown, TCtx>; anti-buffering headers on ReadableStream bodies; httpStatus on errors; `interceptors` around runProcedure; `validation` forwarded into it; `onError` option / `FetchHandlerOnError` or default console.error for what protocol isUnexpectedError selects; stream check after lookup when `codec.streams === false`, then `HandlerPlugin.onProcedure` (skipped with no plugins), safety net in successResponse)
  streams.ts          isStreamProcedure (reads the `'~pfStream'` key `stream()` sets, inline — no @ts-pf/stream import), streamCodecError (BAD_REQUEST `Stream procedure requires a streaming codec`), closeUnsentStream (return() once, rejection dropped)
  request-lifetime.ts keepRequestAlive (private WeakMap: streamed body → final Request → each Request a plugin replaced; undici drops a collected Request's signal link)
  plugins.ts          HandlerPlugin
  cors-plugin.ts      CORSPlugin / CORSPluginOptions
  request-limit-plugin.ts RequestLimitPlugin / RequestLimitPluginOptions (content-length precheck; rewraps a body from request.url, never new Request(request, init))
  request-headers-plugin.ts RequestHeadersPlugin / RequestHeadersPluginContext
  response-headers-plugin.ts ResponseHeadersPlugin / ResponseHeadersPluginContext
packages/client/src/
  client.ts           createClient<T = never> proxy (each node caches its child proxies, so `client.a === client.a`; optional interceptors/plugins; `{ '~error': ... }` result type when T is omitted and not inferable)
  link.ts             Link
  as-result.ts        asResult, CallResult
  is-local-failure.ts isLocalFailure (local === true)
  call-interceptor.ts CallInterceptor (`runCallInterceptors` not exported)
  plugin.ts           CallPlugin, applyPlugins
  intercept.ts        intercept(link, opts) — empty lists are identity
  events.ts           onStart / onSuccess / onError / onFinish
  retry-plugin.ts     RetryPlugin (default isLocalFailure; skip abort)
  dedupe-plugin.ts    DedupePlugin (in-flight)
  cache-plugin.ts     CachePlugin (ttl required; success only)
packages/client-http/src/
  fetch-link.ts       FetchLink (binds fetch to globalThis; relative url resolved against baseUrl once in the constructor; signal, duplex: 'half'; protocol-header rethrow; localFailure on network/abort)
  interceptors.ts     raw fetch throws, not mapped PFError; next(replacement) links the replacement to the request it replaced
  request-lifetime.ts keepRequestAlive (private copy of the server-http helper: response body → sent Request; only a ReadableStream body whose content type is not JSON)
packages/file/src/
  index.ts            re-exports MultipartCodec only
  codec.ts            MultipartCodec (`streams: false`; wraps an EnvelopeTextCodec, default JsonCodec; mimeType / isJsonContentType / jsonBodySource from http)
  files.ts            Blob walk / placeholder inject (internal)
packages/stream/src/
  index.ts            StreamCodec + stream()
  codec.ts            JSONL wrap of an EnvelopeTextCodec, default JsonCodec (`streams: true`; in-band failure lines via toWireError → PFError without status; content-type / body-source helpers from http)
  schema.ts           stream() Standard Schema (`'~pfStream'` brand; item checks in a hand-written iterator, not an async generator, so return() before the first next() still reaches the source)
  jsonl.ts            JSONL read/write (internal; the producer's return() runs once on cancel or an unwritable item, rejection dropped)
  cancel-body.ts      cancelBody — both codecs' output readers cancel the response body on exit, after releasing the lock, not awaited (internal; request bodies are never cancelled)
  item-stream.ts      isItemStream = protocol isAsyncIterable minus ReadableStream (bytes, not items; internal, not exported — sse-codec imports it; message-server and message-client inline the same 3 lines)
  sse-codec.ts        SseCodec (merged from @ts-pf/sse at 1.0): SSE output wrap of StreamCodec (`streams: true` — JSONL input through StreamCodec; event: error via toWireError → PFError without status; isItemStream from item-stream.ts; inner is an EnvelopeTextCodec; mimeType / jsonBodySource from http)
packages/docs/src/
  index.ts            catalog, docs, getDocs, walkContract, toJsonSchema, registerJsonSchemaConverter, canonicalize
  canonicalize.ts     canonicalize — sorted-keys copy (byte-stable JSON); catalogHash in codegen hashes it; no node: imports
  docs.ts             docs() overloads: docs(description) ≡ docs({ description }); the object form's const generics keep tags / hidden literal (mcp type filters); getDocs
  catalog.ts          catalog(); protocolErrors derived from ProtocolErrorCode + PROTOCOL_HTTP_STATUS (no local table); requireDescription (after filter; description or summary, non-blank; one Error listing every key) expand → CatalogExpand (fields as output schemas; omitted with schemas: false).
packages/openapi/src/
  index.ts            openapi, OpenAPIOptions, OpenAPIDocument
  openapi.ts          document assembly: resolveProfile, streams: 'omit' catalog filter, protocol / shared error components (or shared-errors.ts), one path per procedure (or an x-ts-pf-streams entry), hoister.finish() → data component names, catalogHash → info, applySchemaPasses
  operation.ts        one POST operation: <path>.Request / Success envelopes (inline under envelopes: 'inline') around <path>.Input / Output (procedureSchemas); emptyInputNull; x-ts-pf-errors, x-ts-pf-expand
  streams.ts          isStreamProcedure; streams: 'components' x-ts-pf-streams entry (input / inputItem / item / output refs + error codes)
  errors.ts           operationErrors (declared then protocol codes, pure) + errorResponses (grouped by status); TsPf.Error.<CODE> (protocol), Error.<CODE> (declared, same data shape everywhere), else <path>.Error.<CODE>
  profile.ts          OpenAPIOptions profile: resolveProfile (defaults / PROFILES table, explicit options win; enumNames / catalogHash are not profile keys), applySchemaPasses (naming → enumNames → closeInputs → dropFormatPatterns → constAsEnum → hoist → discriminators → canonical; all off by default)
  shared-errors.ts    errors: 'shared': ErrorCode, RpcError, <Code>Data (protocol <Code>ErrorData); one data shape per code or throw; errorCodes → x-ts-pf-errors
  naming.ts           naming: 'pascal' post-pass: dotted names derived from the catalog → PascalCase, bare id Input / Output aliases dropped, clashes throw, refs rewritten; returns the rename map
  close-inputs.ts     closeInputs: additionalProperties: false on input-only components / request bodies (not allOf members or combinator nodes)
  const-enum.ts       constAsEnum: 'exceptTags': const → enum [v], except union tag properties (refs followed)
  format-patterns.ts  dropFormatPatterns: drop pattern next to a JSON Schema 2020-12 format
  enum-names.ts       enumNames: inline enums with an entry's value set → $ref to the named component; component roots untouched; unused entries warn
  hoist-objects.ts    hoist: 'objects': nested inline objects of data components (never envelopes) → structural names (pascal concat / path dotted; Item, Value, tag or OptionN), dedupe by canonical shape (alphabetically first name), clash throws, one warning
  discriminators.ts   discriminators: discriminator { propertyName, mapping } on oneOf / anyOf of whole-component $refs with a unionTag
  tags.ts             unionTag: the property every variant requires with a distinct string const / one-value enum (alphabetically first)
  document.ts         mapDocumentSchemas (every schema root, with its side, incl. x-ts-pf-streams entries), componentTarget, resolveComponent
  hoist.ts            createHoister: normalize each schema, lift root $defs / definitions to components (<id> / <id>Input split; same-side conflicts, taken <id>Input, name collisions throw; Zod __schemaN per host), shapeKey; finish() returns the data component names
  normalize.ts        drop nested $schema; outputs drop additionalProperties: false
  refs.ts / walk.ts   $ref helpers; keyword-aware schema map with the source node (never touches const / enum / default), forEachSchema
  envelope.ts / names.ts  protocol envelopes (stay closed) + the shared RpcError envelope; component names (sanitized), pascalCase
packages/codegen/src/
  index.ts            emit, emitFiles, catalogHash, diffCatalog, EmitOptions, EmitFile, CatalogDiff, CatalogChange
  hash.ts             catalogHash = sha256 of @ts-pf/docs canonicalize(catalog) (node:crypto)
  files.ts            emitFiles — flat group + procedure .d.ts; entry contract.d.ts; _phantom.d.ts only if some error has data; catalogHash on the entry only; headers are role + path/call/parent (procedure `group:`, group `parent:`)
  cli.ts              emit / pull / hash / diff; --out-dir; diff exits 2 on breaking, 1 on usage / read / parse errors (not exported from ".")
  diff.ts             diffCatalog — catalog / procedure level: protocol version, procedures by key, unary ↔ stream, schema slots (input = sent, output + error data = received), errors by code, deprecation expand (key / at / fields; removal breaking, addition safe; field schemas compared as output).
  diff-schema.ts      JSON Schema walker for diffCatalog (internal): local $ref / $defs, type (integer ⊂ number), null, enum / const, properties / required / additionalProperties, anyOf / oneOf (const-tag or equal-schema matching), items, min* / max* bounds; other keywords → safe unknown-change
  schema-util.ts      isRecord / normalizeType / resolvePointer / escapePointer / unescapePointer shared by print-type.ts and diff-schema.ts (internal)
  jsdoc.ts            JSDoc from catalog docs() (internal; not exported)
packages/message/src/
  index.ts            frames, MessageSession, Duplex, encodeFrame, decodeFrame, createMemoryDuplex, createPortDuplex, createWsDuplex, WebSocketLike, createPushQueue / PushQueue / PushQueueOptions, BackpressureOptions / StallInfo / Backpressure / resolveBackpressure / DrainWaiter / DrainOutcome
  duplex.ts           Duplex (send(): void | Promise<void> — a promise = above the write mark, must settle on close, rejection closes; optional pause() / resume()); createMemoryDuplex({ highWaterMark? }) — per-end inbox, one flush microtask, pause holds delivery, drain promise above the mark (sync without the option)
  backpressure.ts     BackpressureOptions / StallInfo (public); Backpressure / resolveBackpressure / DrainWaiter / DrainOutcome (`@internal`, for the two bindings); DEFAULT_HIGH_WATER_MARK (1 MiB) / DEFAULT_DRAIN_TIMEOUT (30 s); resolveBackpressure (defaults + TypeError naming the option; identity on a resolved object, `false` stays `false`; default onStall warns on 'aborted' only); DrainWaiter (per-call wait: resolves first then notifies, onStall throws swallowed; onStall('paused') once, timer → 'timeout' + onStall('aborted'), cancel() → 'cancelled'; a second concurrent wait throws)
  session.ts          MessageSession; SendResult `{ ok: true, drained? }` (sendText wraps a thenable from duplex.send in untilDrainedOrClosed — resolver held in a `pendingDrains` Set only until it settles, flushed by enterClosed; a rejection closes the session; `pendingDrainCount` is an @internal test hook); onFrame(frame, size) with size = text.length (the receive-side mark unit); a throwing onHello → hello-error with toWireError(thrown)
  error.ts            errorFromEnvelope (no HTTP status table; status stays undefined); no `localFailure` re-export (removed at 1.0; it is in protocol)
  push-queue.ts       createPushQueue(options?) / PushQueue — push(value, size = 1), one pending next(), one-shot end() / fail(error); bounded: onPause once buffered > highWaterMark, onResume once <= half or on end / fail; never drops (message-server input queues, message-client output queues; no local copies)
  port.ts             createPortDuplex — send is always sync, no pause / resume (a MessagePort has no buffer signal and cannot stop receiving); documented limitation
  ws.ts               createWsDuplex(socket, { highWaterMark? }) — WebSocketLike gains optional bufferedAmount / pause / resume; listener event `{ type?, data? }` (`type` keeps the parameter from being a weak type so npm `ws` 8 sockets fit; guarded by `ws*.test-d.ts`, do not drop it); drain promise while bufferedAmount > mark (10 ms poll, cleared on close) or while the CONNECTING queue > mark (resolved by the open flush); pause / resume forwarded only when the socket has them
  stdio.ts            createStdioDuplex — ./stdio only; send returns a promise when output.write() is refused (resolved on 'drain' or close); pause / resume = input.pause() / input.resume()
packages/message-server/src/
  index.ts            DuplexHandler, PortHandler, WsHandler, HandlerOptions, type BackpressureOptions / StallInfo (re-exported from message), type WebSocketLike (no stdio; not attachRouter, not the duplex adapters)
  duplex.ts           DuplexHandler — bind(duplex, { context }) over any message Duplex (TCtx inferred from app's context brand); resolves `backpressure` in the constructor so a bad option throws at `new`; Port/Ws/Stdio wrap it
  port.ts             PortHandler = createPortDuplex + DuplexHandler (adds `port` to the context factory info)
  ws.ts               WsHandler = createWsDuplex(socket, { highWaterMark }) + DuplexHandler (adds `socket`); the bind handle's close(code?, reason?) closes the socket with them before the session (whose own close would send 1000)
  stdio.ts            StdioHandler = createStdioDuplex + DuplexHandler (adds `input` / `output`) — ./stdio only
  shared.ts           HandlerOptions (exported, `interceptors`, `validation`, `backpressure`); attachRouter / AttachRouterOptions (internal: one MessageSession, the inflight map, PROTOCOL.md frame routing, onHello context factory — a value context settles with zero awaits; a non-PFError throw goes to onError, a PFError does not (it is the hello-error); the pausedQueues counter that calls duplex.pause?.() / resume?.() connection-wide); contextWithInfo
  call.ts             ServerCall (internal per-id state: abort signal (a cancel before the handler resolves closes the stream it then returns, return() once via closeIterator), bounded in-item queue (push(value, size) → host.pauseReads / resumeReads), output iterator, DrainWaiter, the one send site with the PROTOCOL.md substitute-frame rule returning `{ drained? } | false`); emitStream awaits drained between items (awaitDrain), abortStalled on timeout (signal, return() once, frames dropped, sendResultErr INTERNAL `Peer did not drain within <n> ms`, no onError) + dispatchCall; result-frame errors via toWireError; local isItemStream
packages/message-client/src/
  index.ts            DuplexLink, PortLink, WsLink, type WebSocketLike, type LinkOptions, type BackpressureOptions / StallInfo (re-exported from message) (no stdio; not the duplex adapters)
  duplex.ts           DuplexLink — Link over any message Duplex (session, id allocation, frame routing, close); resolves `backpressure` in the constructor; the pausedQueues counter that calls duplex.pause?.() / resume?.(); Port/Ws/Stdio wrap it
  port.ts             PortLink = createPortDuplex + DuplexLink
  ws.ts               WsLink = socket open / close state machine + createWsDuplex(socket, { highWaterMark }) + DuplexLink (validates `backpressure` in its own constructor because the DuplexLink is built on open)
  stdio.ts            StdioLink = createStdioDuplex + DuplexLink — ./stdio only
  shared.ts           LinkOptions (exported, `backpressure`); abortedFailure / awaitWithAbort / isItemStream (internal; protocol isAsyncIterable minus ReadableStream)
  call.ts             ClientCall (internal per-id state: pending-first → streaming-out → done, in-item pump awaiting drained via a DrainWaiter (timeout → localFailure `Peer did not drain within <n> ms` + cancel + return() once), bounded output queue (push(value, size) → host.pauseReads / resumeReads), abort listener, cancel-on-break iterator); isPFError / localFailure from protocol
packages/swr/src/
  index.ts            createSwr + public types
packages/mvc-kit/src/
  index.ts            bindClient, DisposeSignalHost, issuesToFieldErrors (keys by first path segment, `{ at }` for a nested FormModel), IssuesToFieldErrorsOptions, taskIssues (VALIDATION issues off a TaskState cause via protocol isPFError)
packages/astro/src/
  server.ts           createAstroHandler, createAstroLocalClient, withBase (./server; context typed from the app's TCtx via NoInfer; createAstroHandler hands the context function to FetchHandler.handle, resolved at its step 3 inside the error path — never awaited before handle)
  client.ts           createAstroClient<T = never> (./client; forwards baseUrl; `{ '~error': ... }` result when T is omitted, like createClient)
  with-base.ts        withBase
  index.ts            re-exports client only
packages/mcp/src/
  meta.ts             mcp() (./meta entry; no imports; const type parameter), McpEffect, McpMeta, MCP_KEY
  index.ts            root: createToolkit, all, bindTools, audit, the five Mcp* types (incl. McpToolInfo), type-only builder / toolset types
  sdk.ts              createMcpFactory (./sdk): per-request McpServer, passthrough StandardSchemaWithJSON, cacheHints, scopeChallenge from McpTools.scopesFor; app form walks implemented leaves (~pf.contract) into tool specs
  types.ts            McpCallInfo (tool?: McpToolInfo), McpToolInfo ({ name, path, meta }, frozen, one per BoundTool; also on the info each tool's .visible() gets), McpToolDefinition, McpToolResult, McpTools
  infer.ts            type helpers (KeysOfUnion, DeclaredKeysOfUnion, DistOmit, In/Out/Meta/Err, ProcPaths)
  names.ts            ToolName / toolName, HostToolNames, host scope + get_/call_ names, DollarGuard ($-key error)
  node.ts             ToolkitNode type + lazy memoized Proxy over a contract node ('~node' info)
  tool.ts             ToolBuilder type (default-param .input, constrained-return .output, literal error stubs, .visible / .scopes), ToolSpec (runtime '~tool'), Visibility, immutable createToolBuilder
  composite.ts        $tool composites (path never at type level, '' at runtime)
  all.ts              all() + AllTools / typed inject checks (exclude / effect / tags / literal hidden narrow the type); runtime filters hidden / effect / tags / exclude; visible / scopes per tool; inject fails closed (throws on unreadable input keys and on keys no selected input declares, the runtime twin of the DeclaredKeysOfUnion type check, collected before the hidden / tags filters so it is never stricter than the types; open inputs take every key)
  toolset.ts          $toolset / $host runtime + NameCheck / HostsCheck types (the RouterImplCheck trick)
  coverage.ts         CoverageCheck type + uncoveredPaths runtime ($coverage throws too)
  toolkit.ts          Toolkit type + createToolkit (root $ members)
  tool-meta.ts        effect / description / tags / aliases / hidden / annotations from spec + contract meta; contractMeta (procedure meta) and NO_META (frozen {} for composites and host tools)
  schema.ts           model-facing JSON Schema (toJsonSchema, $ref inlining, injected-key removal across union / allOf members, object root; procedureInputKeys → { keys, open } or undefined; issues with levels for audit)
  bound-tool.ts       BoundTool: definition + schema + info (McpToolInfo, for .visible() and calls) computed once per tool
  executor.ts         appExecutor (lookupProcedure + runProcedure; createLocalClient for mapper call) / clientExecutor (static or per-caller client, built once per call; tells a createClient proxy from a factory once)
  call.ts             one call: context → inject / .input map → procedure → .output map + check → result; errors via error-text
  error-text.ts       VALIDATION issues + schema; declared .errors() text; other PFError code: message; toWireError; reportError (onError or console.error default filtered by protocol isUnexpectedError)
  result.ts           success / isError results, maxResultChars truncation
  host.ts             get_* / call_* entries per bucket (split by effect), resolved per caller (visible inner set; search index built once per bucket from `options.search`), discovery (a search throw → `onError` + error result), categories, name enum cap, per-inner scopes
  search.ts           tokenize + SearchFactory: bm25Search (default), denseSearch / hybridSearch (app-supplied embed, lazy cached tool vectors, RRF)
  bind.ts             bindToolset (entries map; fixed list when nothing is per-caller; scopesFor) + bindTools overloads (AppBinding / ClientBinding)
  scopes.ts           OAuth scope-token check, step-up set (granted ∪ required)
  audit.ts            audit(toolsets, options)
```

Do not merge handler + implementer. Do not put HTTP in contract. Do not put FetchHandler in server. Do not put FetchLink in client. Do not put RpcCodec in protocol.

## Happy path

```ts
import { procedure, router } from '@ts-pf/contract'
import { createImplementer } from '@ts-pf/server'
import { FetchHandler } from '@ts-pf/server-http'
import { createClient } from '@ts-pf/client'
import { FetchLink } from '@ts-pf/client-http'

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
// asResult(client.planet.find({ id: 1 })) — result.error.code === 'NOT_FOUND' narrows data
```

Runnable form of this happy path: `examples/hello` (`npm run dev` listens; the other examples are smoke-tested only). Split-repo typed client: `examples/codegen`. Message: `examples/message`. Streams: `examples/stream`. Plugins: `examples/plugins`.

Files are opt-in. Do not put this in the default happy path:

```ts
import { MultipartCodec } from '@ts-pf/file'
import { FetchHandler } from '@ts-pf/server-http'
import { FetchLink } from '@ts-pf/client-http'

const codec = new MultipartCodec() // optional { maxFiles, maxFileSize, inner }
new FetchHandler(app, { codec })
new FetchLink({ url: '/rpc', codec })
```

Streams are opt-in too:

```ts
import { stream, StreamCodec } from '@ts-pf/stream'
import { FetchHandler } from '@ts-pf/server-http'
import { FetchLink } from '@ts-pf/client-http'

const streamCodec = new StreamCodec()
new FetchHandler(app, { codec: streamCodec })
new FetchLink({ url: '/rpc', codec: streamCodec })
procedure.output(stream(z.object({ token: z.string() })))
```

SSE is opt-in output framing of the same contracts:

```ts
import { SseCodec, stream } from '@ts-pf/stream'
import { FetchHandler } from '@ts-pf/server-http'
import { FetchLink } from '@ts-pf/client-http'

const sseCodec = new SseCodec()
new FetchHandler(app, { codec: sseCodec })
new FetchLink({ url: '/rpc', codec: sseCodec })
```

Message transports are opt-in too:

```ts
import { PortHandler } from '@ts-pf/message-server'
import { PortLink } from '@ts-pf/message-client'
import { createClient } from '@ts-pf/client'

const { port1, port2 } = new MessageChannel()
new PortHandler(app).bind(port1, { context: { db } })
const client = createClient<typeof contract>(new PortLink({ port: port2 }))
```

Any other pipe is a `Duplex` (`send` / `onMessage` / `onClose` / `close`, JSON text) handed to `new DuplexHandler(app).bind(duplex, { context })` / `new DuplexLink({ duplex })`; the port / ws / stdio classes are those two over their adapters.

`$context<C>()` is the source of context types. `impl.router()` brands the tree with it (`ImplementedRouter<T, TCtx>`; leaves `ImplementedProcedure<TContract, TCtx>`), and `FetchHandler`, the message handlers, `createLocalClient`, and Astro infer `TCtx` from that brand and type `context` with it — so `new FetchHandler(app)` needs no generic and `context: (req) => ({ db, req })` types `req`. Only the router-level brand is read: a tree not produced by `impl.router()` infers `unknown` even if its leaves are branded; use `impl.router()`, or pick procedures into a second `impl.router()` call, to keep the check. Middleware `next({ context })` keys are typed for later middleware and handlers built from that level (`TCurrent`); brands and adapters use `TCtx` only.

Compose is nested objects. `router({ planet: planetContract })` nests slice contracts. `impl.router({ planet: planetApp })` nests finished slice apps (`createImplementer(sliceContract).$context<AppCtx>().router({ ... })`). Root `.use(mw)` prepends; nested procedure `path` is the composed tree. Pick procedures for a second server (`{ list: usersApp.list }`). A slice built with a different `$context`, a handler under another procedure's key, a superset slice, or a missing / extra key is a type error naming the key (`MissingProcedures` / `UnexpectedKeys`); a slice that needs less context than the root provides nests (contravariant brand). No `mergeRouters` / `compose()` / lazy routers.

## Call pipeline

0. `HandlerPlugin.onRequest` — optional `Request` wrap or `Response` short-circuit (CORS preflight). A wrap builds `new Request(request.url, { method, headers, signal, body, duplex: 'half' })`, never `new Request(request, init)` (userland bridges such as srvx pass Request-shaped objects undici cannot clone); every later step sees the wrapped request. A throw (e.g. a `PFError` `NOT_FOUND` for a path not served over HTTP) takes step 6 like any protocol error — there is no `filter` option. Prefix miss skips plugins.
1. Method check, then protocol version, then lookup procedure, then codec stream support. Non-POST → `METHOD_NOT_ALLOWED` (Fetch; no call interceptors). Request `x-ts-pf-protocol` present and not `PROTOCOL_VERSION` (trimmed) → `BAD_REQUEST` `Unsupported protocol version`, the message handshake's string (Fetch; no call interceptors; absent is accepted). Miss → `NOT_FOUND` (no call interceptors). `codec.streams === false` and the contract input or output carries the `'~pfStream'` brand → `BAD_REQUEST` `Stream procedure requires a streaming codec` (Fetch; no call interceptors; the flag is read once in the constructor, so other codecs skip the check). All four answer before the body is read. Then `HandlerPlugin.onProcedure({ request, path, meta })` (Fetch; array order; `meta` = `getProcedureMeta(procedure)`; a `Response` short-circuits through step 7 and skips later `onProcedure`s; a throw takes step 6; no `context` yet) — the last step before the body is read.
2. Decode body (`RpcCodec`; JsonCodec is JSON, MultipartCodec may be multipart, StreamCodec may be JSONL, SseCodec may be JSONL input / SSE output). Runs only for a known procedure.
3. Context factory, then `HandlerPlugin.onContext` — replace context (header bags)
4. CallInterceptor onion around `runProcedure` (`FetchHandler({ interceptors, validation })`, `HandlerOptions.interceptors` / `HandlerOptions.validation`, `createLocalClient` `{ interceptors, plugins, validation }`). `[0]` outermost. `next()` may be called more than once, concurrently; `runProcedure` gives each `next()` its own `Execution` state object (built by its `execute(state)` thunk; the steps below are module-level functions over that object, not closures), so each run owns its `input` / `context` / `signal` (do not hoist them back to `runProcedure` scope or into shared closure variables). Inside `next()`:
   - `.use()` middleware — `input` is unvalidated; `meta` (the procedure's contract meta, the same object on `.useAfter()`, the `CallInterceptor` ctx, and `getProcedureMeta`) is already there. `next()` is single-call (shared execution `input` / `ctx`; documented, not guarded); `next()` returns the handler's output (after the output check when it runs), before `wrapIfAsyncIterable`, so `mapStreamErrors` in the first `.use()` maps mid-stream throws and the result is still finalized (`data` checked, declared `status` filled when unset; never `message`)
   - Input schema when `validation.input !== false` (default on; `VALIDATION` on fail). Stream input items follow this flag
   - `.useAfter()` middleware — typed `input` when the input check ran; raw value when it was skipped
   - Handler
   - Output schema only when `validation.output === true` (default off; unary failure is `INTERNAL` — server bug; no issues leaked). Stream output items follow this flag (`VALIDATION` with `issues` from `stream()`)
   - `finalizeDeclaredError` on any throw (a declared code with no `status` gets the `ErrorDef.status`, `cause` kept; invalid declared `data` → `INTERNAL`, no payload). Declared error `data` is always checked
5. Encode body (`RpcCodec`). An `isAsyncIterable` output whose encoded body is not a `ReadableStream` (a codec with `streams` unset, or any codec when the contract does not declare `stream()`) → `return()` once (rejection dropped), then the step-1 stream `BAD_REQUEST`
6. On throw (including `METHOD_NOT_ALLOWED`, `BAD_REQUEST` `Unsupported protocol version`, `NOT_FOUND`, `BAD_REQUEST` `Stream procedure requires a streaming codec`, and codec `BAD_REQUEST` — invalid JSON or an envelope object with keys but no `input`): `HandlerPlugin.onError` (side-effect only, array order), then the `onError` option — or, when absent, `console.error` for non-`PFError` throws and `INTERNAL` `PFError`s only (protocol `isUnexpectedError`) — then encode failure. HTTP status from `httpStatus(error)`. Throws after a stream has started are in-band codec items and skip this step.
7. `HandlerPlugin.onResponse` — every matched `Response` (success, 405, errors, short-circuit)

`createImplementer(contract).use(mw).router({...})` prepends `mw` onto every procedure in that tree.

`createLocalClient(app, { context, interceptors?, plugins?, validation? })` runs call interceptors around `runProcedure` (middleware → input check unless `validation.input` is false → handler → output check only when `validation.output` is true) in-process. Interceptors and `validation` attach per caller, not on `createImplementer`. `[0]` is outermost. `next({ context })` replaces context (does not merge). Client `intercept()` with empty lists returns the same `Link`. Server adapters omit empty `interceptors`; `runProcedure` no-ops on a missing/empty array. Interceptors see finalized throws from `finalizeDeclaredError`. Do not consume AsyncIterable output; return the wrapped iterator. No `HandlerPlugin`, no `RpcCodec` / HTTP. `runProcedure` validates declared error `data` (invalid → `INTERNAL`) and wraps async iterables so mid-stream throws get the same check. Duplicate `CallInterceptor` types — do not import from `@ts-pf/client`.

Steps 0–3 and 5–7 are Fetch (`HandlerPlugin` + `RpcCodec` + `Request`/`Response`) in `@ts-pf/server-http`. Message adapters replace those with JSON text frames and still run `lookupProcedure` + `runProcedure` for the lookup part of step 1 (the method and version checks and `onProcedure` are Fetch-only; the message handshake checks `v` instead) and step 4. Do not await `runProcedure` inside `MessageSession.onFrame`.

Client: `createClient` / `intercept()` call interceptors (path + input + signal) → `Link.call` → (Fetch only) encode → `FetchInterceptor` onion → fetch → decode → mapped `PFError`. Fetch interceptors see raw throws / `Response`s, not `PFError`.

## Schemas

`procedure.input` / `.output` accept unconstrained `S`. `.input(S)` sets two types: the caller side (`ContractProcedure`'s first parameter, `InferContractProcedure['input']`, read by `ContractClient`, `InferContractInputs`, swr, and mcp) is `InferSchemaInput<S>`, so a `.default()` field is optional; the handler side (the fifth parameter, `['parsedInput']`, read by `ProcedureBuilder` through `ContractShape`) is `InferSchemaOutput<S>`. `.output(S)` is `InferSchemaOutput<S>` on both sides (output checks default off, so the client gets what the handler returned). `stream(item)` follows the same split per item. This matches the catalog (`io: 'input'` for inputs), so codegen's `ContractProcedure<I, O>` is the caller type. `.expand({ key, at?, fields })` adds the 6th parameter, `Expansion<Key, At, ExpandFields<F>>` (`InferSchemaOutput` per field: types, not schemas, so codegen and hand-written contracts write the same thing); `.output()` stays the wide schema, the only one the server, catalog `output`, openapi, and mcp see. Both infer types read, in order:

1. Zod 4-style `_zod.input` / `_zod.output`
2. TypeBox `~kind` walk (`typebox-static.ts`). Do not import `typebox`'s `Static`: that import would be emitted into published types and make the optional peer required for `skipLibCheck: false`.
3. Standard Schema `~standard.types`

Runtime `validateSchema`: user `registerSchemaAdapter` (first `accept` match) → `'~standard' in schema` → TypeBox `~kind` string → throw. TypeBox adapter dynamic-imports `typebox/value` (optional peer) only when validating a TypeBox schema.

## How to add things

| Want | Do |
|---|---|
| Another validator | `registerSchemaAdapter` or `packages/contract/src/adapters/<vendor>.ts` |
| CORS / headers / request limits | `CORSPlugin` / `RequestHeadersPlugin` / `ResponseHeadersPlugin` / `RequestLimitPlugin` on `FetchHandler`. New plugin = new file implementing `HandlerPlugin` in `@ts-pf/server-http`; one that rewraps the request keeps a test with a non-undici `instanceof Request` object (see `request-limit-plugin.test.ts`). Per-file limits (`maxFiles` / `maxFileSize`) are `MultipartCodec` options; the total body cap is `RequestLimitPlugin`. Do not add `order`/`before`/`after`. |
| Extra HTTP body encodings | new `RpcCodec` (or wrap `JsonCodec`) in/near `@ts-pf/http`. Encode is `{ contentType, body }`, not a raw string. Set `streams` (`true` / `false`). |
| File/Blob | `@ts-pf/file` `MultipartCodec` on `FetchHandler` / `FetchLink` `{ codec }`. |
| AsyncIterable streams | `@ts-pf/stream` `StreamCodec` + `stream()` on `.input()` / `.output()`. Root only. JSONL envelopes. Nested streams and File/Blob in items are `BAD_REQUEST`. |
| SSE output | `@ts-pf/stream` `SseCodec` on `FetchHandler` / `FetchLink`. Same `stream()` contracts. |
| API docs / procedure catalog | `@ts-pf/docs` `docs()` + `catalog()`. |
| A human guide (concepts, errors, a walkthrough) | `docs/<name>.md` (index it in `docs/README.md` and the root README "Guides" list, and add it to `GUIDE_ORDER` in `site/scripts/sync-docs.mjs` or the site sorts it last). `check:snippets` type-checks fenced `ts`. The Starlight site copies it; do not add a second page under `site/src/content/docs/`. |
| A package page on the docs site | that package's `README.md`. `site/` generates the Starlight page. Do not hand-write `site/src/content/docs/packages/<pkg>.md`. |
| OpenAPI 3.1 document | `@ts-pf/openapi` `openapi(catalog(contract), { info })`. POST JSON RPC only. |
| Split-repo typed client | `@ts-pf/codegen` `emit(catalog)` (one `.d.ts`). Large contracts: `emitFiles(catalog)` (one file per group and procedure; entry composes them; `_phantom.d.ts` only if some error has data). JSDoc from `docs()`; other `.meta()` stays on catalog JSON. |
| Breaking-change check | `@ts-pf/codegen` `diffCatalog(previous, next)` / `ts-pf-codegen diff old.json new.json` (exit 2 on breaking). Direction-aware (input = sent, output / error `data` = received). New JSON Schema keyword support goes in `diff-schema.ts`; unmodeled keywords stay safe `unknown-change`, never breaking. |
| Message transports (WS / stdio / MessagePort) | use existing `@ts-pf/message` / `message-server` / `message-client`. Do not fold into `FetchHandler`. Do not invent `TransportHandler`. Stdio is `./stdio` only. Slow peers: `HandlerOptions.backpressure` / `LinkOptions.backpressure` (`BackpressureOptions`, on by default); never a new frame. |
| A new **pipe** (WebTransport, Chrome port, Electron IPC, Unix socket) | write a `Duplex` (`send` / `onMessage` / `onClose` / `close`, JSON text), then `new DuplexHandler(app).bind(duplex, opts)` / `new DuplexLink({ duplex })`. Handshake, multiplexing, cancel, and slow-peer protection are already there — never copy `attachRouter` / `ClientCall`. Backpressure comes from the duplex: return a promise from `send` while the pipe is above its write mark (WebTransport `writer.ready`, a Node `drain`; it must settle on close) and implement `pause` / `resume` when the pipe can stop receiving; return `void` and omit them when it cannot (Electron IPC, Chrome `runtime.Port`). Only a pipe that cannot carry the message frames is a new adapter package that calls `runProcedure` / implements `Link`. Never touch `createImplementer`, middleware, or `createClient`. |
| A new **paradigm** (gRPC, GraphQL, REST) | projection like `@ts-pf/openapi`, not an adapter of `runProcedure`. Exception: a paradigm whose calls should run the real procedure (MCP tools) is a projection **plus** an executor — `@ts-pf/mcp` projects the contract into tool definitions and calls `lookupProcedure` + `runProcedure` in-process (or a typed client remotely), while its own SDK owns the wire. It reuses no ts-pf wire handler. |
| MCP tools for LLM clients | `@ts-pf/mcp`: `createMcpFactory(app, …)` for one call; `createToolkit` / `all` / `$toolset` / `$host` / `$coverage` / `bindTools` to shape. Serving is `@modelcontextprotocol/server` v2 (`createMcpHandler` / `serveStdio`). New builder methods go in `tool.ts` (type + runtime together) and keep the spike's mapper generic patterns; check type cost with `npm run bench:types -w @ts-pf/mcp` (about +0.4 s and +0.7M instantiations over contract + app at 400 procedures; budget about +1 s). |
| SWR (React) | `@ts-pf/swr` `createSwr(client)`. |
| mvc-kit (MVVM) | `@ts-pf/mvc-kit` `bindClient(client, host)` + `issuesToFieldErrors` + `taskIssues`. |
| Astro endpoints and `.astro` pages | `@ts-pf/astro` (`createAstroHandler` / `createAstroLocalClient` / `createAstroClient` / `withBase`). Do not fold into server-http or client-http. |
| TanStack Query, Node HTTP, EventPublisher | **new package** under `packages/`. Do not fold into contract/server/client. Same PR: `agent/<pkg>.md` (+ a catalog row in `packages/contract/agent/ts-pf.md`), `"files"` includes `agent`, and `keywords` (shared family terms plus package-specific). |
| Consumer agent doc | `packages/<pkg>/agent/<pkg>.md` plus the `## API` list in `packages/<pkg>/README.md` in the same PR as a public API / name / happy-path change (`check:skills` cross-asserts agent-doc API symbols against the README; `check:snippets` type-checks fenced `ts` blocks). Entry file `agent/ts-pf.md` on contract is the catalog; opt-in happy-path snippets are in `agent/ts-pf/opt-in.md`. Index: `skills/README.md`. `npm run check:skills`. Do not add `@ts-pf/skills`. |
| Typed errors on a procedure | `.errors({ CODE: { status?, message, data? } })`. `status` is optional HTTP / OpenAPI metadata; omitted → HTTP 400 via `httpStatus()`. Handler: `throw errors.CODE(data)` (a hand-built `new PFError({ code: 'CODE' })` gets the same declared status from `runProcedure`). `ClientError<E>` is declared variants plus remaining protocol codes; its `status?: number` is the HTTP response status over Fetch and `undefined` on message transports and mid-stream items (guard it: `err.status ?? 400`). `asResult` → `CallResult<T, E>`. Non-JS clients switch on JSON `error.code`. `isLocalFailure` is `local === true`. Do not put `status` or `cause` in `{ ok: false, error }`. |
| Retry / in-flight dedupe / cache | `RetryPlugin` / `DedupePlugin` / `CachePlugin` on `createClient(link, { plugins })`. Server `DedupePlugin` via `createLocalClient` `{ plugins }` or `applyPlugins` into `FetchHandler`/`HandlerOptions` `{ interceptors }`. Not FetchLink internals. Not Fetch interceptors (they cannot see structured input without cloning body). Skip `AsyncIterable` input; `CachePlugin` also does not cache iterable output. Server default dedupe keys every unary call — pass `key` to restrict to reads (unsafe for non-idempotent writes). Batch still refuse. |
| Timeout | `AbortSignal.timeout` — userland. |
| Batch | refuse. Out of scope. |
| Feature-slice / multi-server compose | Nested `router({ planet: planetContract })` and `impl.router({ planet: planetApp })`. Pick procedures for a smaller tree. Same `AppCtx` on every slice. Do not add `mergeRouters` / `compose()` / lazy routers. |

New **published** packages: `version` `0.0.0`, `license: "MIT"`, a `LICENSE` copy of the root file (npm packs it regardless of `files`), `engines.node >=22`, `files: ["dist", "agent"]`, `keywords` (shared `ts-pf` / `typescript` / `rpc` / `typesafe` / `typed-rpc` / `api` / `contract-first` plus package-specific terms), `agent/<pkg>.md`, `exports` → `dist` (mirror extra paths such as `./stdio`), `publishConfig.access: "public"` only (do not put `exports` in `publishConfig`; npm leaves workspace `exports` in the tarball), `tsconfig.json` / `tsconfig.build.json` that extend root `tsconfig.base.json` (no `DOM`) or `tsconfig.dom.json` (adds `DOM`) and hold only per-package keys, `tsc -p tsconfig.build.json`, a `vitest.config.ts` with `resolve.alias: selfAlias(import.meta.url)` from root `vitest.shared.ts` (own name and `exports` subpaths → `src`), Biome, a `.changeset/*.md`. Internal `@ts-pf/*` deps (prod and dev): `^` plus the current version of each workspace package, written by hand (not `"*"`, not an exact pin, not `workspace:*`); `changeset version` raises the floor on every release but never rewrites `"*"`, and `check:deps` fails on anything else. Add the package name to the `fixed` group in `.changeset/config.json` (every published package shares one version; `check:deps` fails when one is missing). Depend downward only (no client↔server, no server-http↔client-http). Releases use Changesets and publish to npm dist-tag `latest`. Do not run `changeset pre enter` or add `.changeset/pre.json`. New **example** packages are `private: true` and should be appended to `.changeset/config.json` `ignore`.

## Anti-patterns

- Client importing `@ts-pf/server` (tests may, as a **devDependency**)
- `@ts-pf/http` imported by contract/server/client (prod)
- `@ts-pf/file` or `@ts-pf/stream` imported by contract/server/client (prod)
- Inventing `TransportHandler`; porting `HandlerPlugin` onto WS / stdio / MessagePort (`DuplexHandler` / `DuplexLink` are duplex-generic *inside* the message family, not a cross-wire handler)
- Reusing `RpcCodec` as a message framer; putting `.ws()` / `.stdio()` / `.port()` on procedures
- Folding SSE or WebSocket into `@ts-pf/server-http`
- Putting `FetchHandler` in `@ts-pf/server` or `FetchLink` in `@ts-pf/client`
- Putting `JsonCodec` / `RpcCodec` / `PROTOCOL_HEADER` in `@ts-pf/protocol`
- Depending on the `ws` npm package (an `@types/ws` devDependency as a `*.test-d.ts` type fixture is fine; no runtime import)
- Awaiting `runProcedure` inside `MessageSession`; context factory on `onFrame`
- Credit / ack frames for message backpressure (protocol 2); a second backpressure option bag; awaiting a synchronous `send` (no `drained`) in the unary or `onHello` path; a `Duplex.send` promise that does not settle on close; reporting a drain timeout through `onError` or a new error code; dropping frames in a receive queue
- Reconstructing HTTP status from `error.code` on message transports
- `OpenAPIHandler` / GET/PUT/path params emitted by `openapi()` (a userland GET bridge post-processes the document); serving the spec from `FetchHandler`; GET handling inside `FetchHandler` / `FetchLink` before the deferred revision 1.3
- `createClientFromCatalog` in v1
- A catch-all plugin manager; ClientContext bags. Keep interface `HandlerPlugin`; class names stay `CORSPlugin` / `RetryPlugin` / `DedupePlugin`, never oRPC `*HandlerPlugin`. `CallPlugin` ≠ `HandlerPlugin`; `FetchHandler.plugins` is HTTP-only.
- Adding retry, timeout, auth refresh, or logging options to FetchLink; using `isLocalFailure` inside Fetch interceptors
- Exporting `runCallInterceptors` from `@ts-pf/client` or `@ts-pf/server`; exporting `FetchInterceptor` from `@ts-pf/client`; adding `close()` to `Link`; putting `path` on `next()` opts
- Putting `status` / `cause` / `local` on `PFError.toJSON()` / the wire envelope
- Widening `asResult` to `CallResult<T, E | PFError>`
- Exporting `createErrorFactory` / `finalizeDeclaredError`
- Importing `@ts-pf/protocol` into contract to share `ProtocolErrorCode`
- Adding `mergeRouters` / `compose()` / lazy routers. Nest `router()` objects.
- Pointing `exports` at `src` and relying on `publishConfig.exports` — npm does not rewrite it.
- Serving MCP through `FetchHandler` / message handlers; `@modelcontextprotocol/sdk` v1 or the low-level `Server`; one shared `McpServer`; contract files importing `@ts-pf/mcp` (only `./meta`); `any` in mcp type helpers (use `never` for contravariant context slots, `unknown` elsewhere)

## Review checklist

- Names match the table in `.agents/rules.md`
- DAG still acyclic; client never depends on server; server never depends on client; server-http never depends on client-http; client-http never depends on server-http (prod); `@ts-pf/http` not imported by contract/server/client (prod); file = http + protocol; stream = http + protocol + contract; sse = stream + http + protocol; docs = contract + protocol + http; openapi = docs; codegen = docs; swr = contract (peer swr); mvc-kit = contract + protocol (peer mvc-kit >=4.9.0 <6); message = protocol; message-server = message + server + protocol (never client); message-client = message + client + protocol (never server prod); astro server entry depends on server-http + server + contract (type-only); astro client entry depends on client-http + client + contract (type-only); neither entry imports the other side; peer astro >= 7.0.0; root `.` is client-only because check-exports requires `.`; mcp = contract + docs + server + protocol (`./meta` no imports; `./sdk` optional peer `@modelcontextprotocol/server >=2.3.0 <3`; client, client-http, server-http dev-only). No `TransportHandler`. Stdio is not on the main index.
- Public exports: contract = builders, router helpers, schema adapters (`validateSchema`, `registerSchemaAdapter`, `toValidationIssues`, `ValidationIssue`), typed errors, infer types. protocol = `PFError`, `PFErrorInit`, `isPFError`, `localFailure`, `ProtocolErrorCode`, `PROTOCOL_MAJOR`, `PROTOCOL_VERSION`, envelope types, `PFResultPromise`, `toWireError`, `isUnexpectedError`, `isAsyncIterable`, `defined` / `Defined`; `./conformance` = `httpConformance`, `httpStreamConformance`, `wsConformance` + their types. Not `JsonCodec` / `RpcCodec` / `PROTOCOL_HEADER` / path helpers. server = implementer, local client, `runProcedure`, `lookupProcedure`, middleware types, `ImplementedProcedure<TContract, TCtx>` / `ImplementedRouter<T, TCtx>` / `RouterImpl<T, TCtx>` (branded), `CallInterceptor`, `CallPlugin`, `applyPlugins`, `onStart` / `onSuccess` / `onError` / `onFinish`, `RunProcedureOptions`, `ProcedureValidation`, `validationError`, `DedupePlugin`, `DedupePluginOptions`, `mapStreamErrors`, `getProcedureMeta`, `ProcedureMeta`. Not `FetchHandler` / `HandlerPlugin` / `runCallInterceptors`. client = `createClient`, `Link`, `asResult`, `CallResult`, `isLocalFailure`, `intercept`, `CallInterceptor`, `CallPlugin`, `applyPlugins`, `onStart` / `onSuccess` / `onError` / `onFinish`, `RetryPlugin`, `RetryPluginOptions`, `DedupePlugin`, `DedupePluginOptions`, `CachePlugin`, `CachePluginOptions`. Not `FetchLink` / `FetchInterceptor` / `runCallInterceptors`. http = `JsonCodec`, `RpcCodec`, `RpcEncodedBody`, `RpcBodySource`, `RpcEncodedText`, `EnvelopeTextCodec`, `PROTOCOL_HEADER`, path helpers, `httpStatus`, `PROTOCOL_HTTP_STATUS`, `mimeType`, `isJsonContentType`, `jsonBodySource`. message = frames, `MessageSession`, `Duplex`, `encodeFrame` / `decodeFrame`, duplex adapters, `errorFromEnvelope`, `createPushQueue` / `PushQueue` (no `localFailure`; that is `@ts-pf/protocol`). message-server = `DuplexHandler`, `PortHandler`, `WsHandler`, `HandlerOptions`, `WebSocketLike` (`StdioHandler` on `./stdio` only; not `attachRouter`, not the duplex adapters). message-client = `DuplexLink`, `PortLink`, `WsLink`, `LinkOptions`, `WebSocketLike` (`StdioLink` on `./stdio` only; not the duplex adapters). server-http = `FetchHandler`, `FetchHandlerOnError`, `HandleResult`, `HandlerPlugin`, CORS/limit/header plugins + option/context types. client-http = `FetchLink`, `FetchInterceptor`. file = `MultipartCodec`. stream = `StreamCodec` + `stream()`. sse = `SseCodec` + `SSE_CONTENT_TYPE`. codegen = `emit`, `emitFiles`, `catalogHash`, `diffCatalog`, `EmitOptions`, `EmitFile`, `CatalogDiff`, `CatalogChange` (the CLI is the `ts-pf-codegen` bin, not exported from `.`; `diff-schema.ts` / `schema-util.ts` stay internal; sorted-key JSON is `@ts-pf/docs` `canonicalize`). Server does **not** export `createErrorFactory` / `finalizeDeclaredError`. Links have `close()` on message-client impls; do **not** add `close()` to `Link`. astro `.` and `./client` export `createAstroClient` and `withBase`; `./server` exports `createAstroHandler`, `createAstroLocalClient`, and `withBase`. `.` does not export `createAstroHandler`. mcp `./meta` = `mcp`, `McpEffect`, `McpMeta`, `MCP_KEY` (no imports); `.` = `createToolkit`, `all`, `bindTools`, `audit`, `McpTools`, `McpCallInfo`, `McpToolInfo`, `McpToolDefinition`, `McpToolResult` plus type-only builder / toolset types; `./sdk` = `createMcpFactory`, `McpFactoryOptions`. `.` never re-exports `createMcpFactory` (it would pull the SDK peer).
- `isLocalFailure` is `local === true`, not `status === 0`.
- `PFError.status` stays optional with no constructor default. `FetchLink` (HTTP response status), `createErrorFactory` and `finalizeDeclaredError` (declared `ErrorDef.status`, the latter only when the thrown declared-code error has none), and `localFailure` (`0`) set it; codec `BAD_REQUEST` throws and the `FetchHandler` stream-codec `BAD_REQUEST` carry an explicit `status: 400` that `httpStatus()`'s protocol table overrides; message-server's own `BAD_REQUEST` / `NOT_FOUND` throws carry `400` / `404` that never reach a frame. A `hello-error` has no status on either side. `errorFromEnvelope`, `StreamCodec`, and `SseCodec` do not stamp one (no 400, no 200).
- `FetchHandler` uses `httpStatus(error)` for `Response.status`. Protocol codes map to the HTTP table; other codes use `error.status ?? 400`. `METHOD_NOT_ALLOWED` is Fetch-only emission.
- `FetchLink` rethrows `PFError` from `decodeResponse` only when `x-ts-pf-protocol` is present. A response `x-ts-pf-protocol` that is present and not `PROTOCOL_VERSION` (trimmed) is rejected before decode (body unread) as `INTERNAL` + HTTP status + `Unsupported protocol version (x-ts-pf-protocol: <value>)` + `cause` = the `Response` — not `local` (it came from a server; `isLocalFailure` false, not retried by default), same shape as the non-RPC wrap. Non-RPC decode wrap uses HTTP status, not `local: true`. `FetchLink` binds fetch to `globalThis`. Streamed `ReadableStream` responses get anti-buffering headers.
- One version source: `PROTOCOL_MAJOR` (`1 as const`) in protocol `envelope.ts`; `PROTOCOL_VERSION` is `` `${PROTOCOL_MAJOR}` `` (type `'1'`, still the string inside `catalog()` / `catalogHash()`). Message `frame.ts` / `session.ts` use `PROTOCOL_MAJOR` for `v`, never a numeric literal. `packages/protocol/tests/protocol-md.test.ts` asserts every `x-ts-pf-protocol:` and `"v":` example in `PROTOCOL.md` matches the constants.
- Message backpressure: `Duplex.send` is `void | Promise<void>`; `MessageSession.send` stays synchronous and surfaces the promise as `SendResult.drained` (resolves on drain or close; a rejection closes). Only `item` / `in-item` senders await it; `result` / `done` / `cancel` / `hello*` and `onHello` have no new await. Server drain timeout: abort signal, `iterator.return()` once, frames dropped, terminal `INTERNAL` `Peer did not drain within <n> ms`, `onStall('aborted')`, no `onError`, connection open. Client drain timeout: `localFailure` with the same message, `cancel`, input `return()` once. Receive queues are bounded in frame text length and pause the duplex (`pause?.()`) connection-wide; nothing is dropped. One `BackpressureOptions` (`highWaterMark` 1 MiB / `drainTimeout` 30 s / `onStall` warn; `Infinity` / `0` / `false` are the escape hatches), validated in every constructor including `WsLink`. `PROTOCOL.md` "Backpressure" documents the server-side condition; no wire bytes change.
- Procedure completeness: `impl.router()` rejects missing/extra keys, a handler under another procedure's key, and a slice with a different `$context` (types, naming the key) and missing/extra keys (runtime). Adapters (`FetchHandler`, message handlers, `createLocalClient`, Astro) infer `TCtx` from the router-level brand only (a tree not produced by `impl.router()` infers `unknown`); `new FetchHandler<AppCtx>(app)` still compiles. Brand members are `?: X | undefined` so a mismatch is TS2322, not TS2375. `RouterImplCheck` / `MissingProcedures` / `UnexpectedKeys` / `PresentProcedures` / `ContractShape` / `ContractKeys` stay internal (not on the package index); `IsContractProcedure` / `InferContractProcedure` are `@ts-pf/contract` exports, the only builder-or-`ContractProcedure` match (no per-package `ContractBuilder<infer …>` copies). A symbol used only in its own file is not `export`ed, so Biome can flag it when it goes dead.
- Errors: unknown throws → `INTERNAL`, no stack in JSON — always via `toWireError` (`FetchHandler` error response, message-server `result` frame, JSONL / SSE in-band failure lines, mcp `error-text.ts` tool error text); do not hand-write `{ code: 'INTERNAL', message: 'Internal server error' }` or re-implement `toJSON()` at a new site that maps a thrown value (the message `hello-error` for a throwing `onHello` maps through `toWireError` too — a `PFError` goes out as its `{ code, message, data? }`, an unknown throw as the fixed literal; the message-server oversize / stringify substitute `result` frame is a fixed `PROTOCOL.md` literal, not a throw mapping). Sites keep the original thrown value for `onError` / logging and pass it to `toWireError` only for the wire. `FetchHandler` logs them with `console.error` unless `onError` is set. Stream detection is protocol `isAsyncIterable` (client/server plugins, `runProcedure` output wrap, `mapStreamErrors`, `FetchHandler` `successResponse` against the encoded body) or a local `isItemStream` composing it with the `ReadableStream` exclusion (stream, sse, message-server, message-client, mvc-kit; swr keeps a copy because it does not depend on protocol). Input checks default on. Output checks, including stream output items, default off (`validation.output: true`). Unary output schema failure → `INTERNAL`, no issues. A bad stream output item → `VALIDATION` with `issues`. Invalid declared error `data` → `INTERNAL`, never serialize the bad payload (always, not behind `validation.output`). `ClientError` narrows `data` from `code`; `status?: number` is transport metadata (HTTP response status over Fetch, `undefined` on message / mid-stream, `0` local). `asResult` is `CallResult<T, E>`.
- Protocol error-code edits update every copy of the closed set: (1) `ProtocolErrorCode` in `packages/protocol/src/error.ts` (source of truth), (2) the duplicated **private** `ProtocolErrorCode` union in `packages/contract/src/infer.ts` (exported as `ContractProtocolErrorCode`; still no protocol import), (3) `PROTOCOL_HTTP_STATUS` in `packages/http/src/http-status.ts`, (4) `packages/docs/src/catalog.ts` — derived from (1) + (3), so it needs no edit but its `VALIDATION` data branch may, and (5) the "Protocol errors" table in `packages/protocol/PROTOCOL.md`. Conformance tests: `packages/http/tests/protocol-table.test.ts` (3 = 1 codes; 3 = 5 statuses), `packages/server/tests/protocol-error-code.test.ts` (2 = 1, type), `packages/protocol/tests/protocol-md.test.ts` (5 = 1 codes).
- `npm run lint && npm run lint:root && npm run check:skills && npm run check:deps && npm run type-check && npm test && npm run build && npm run check:exports && npm run check:snippets`
- Hot-path change (`runProcedure`, call interceptors, event helpers, error factory, `createClient` / `createLocalClient` proxies, `FetchHandler.handle`): `npm run build && npm run bench` before and after, medians in the PR (CONTRIBUTING "Benchmarks").
- Published-package changes include a `.changeset/*.md`. Releases publish to npm dist-tag `latest`. New published packages: `license` / `LICENSE` copy / `engines.node >=22` / `exports` → `dist` / `publishConfig.access` only / `files: ["dist", "agent"]` / `keywords` / `agent/<pkg>.md` / tsconfigs extend `tsconfig.base.json` or `tsconfig.dom.json` / `vitest.config.ts` uses `selfAlias` from `vitest.shared.ts`. Internal `@ts-pf/*` deps are `^<current workspace version>`; a breaking change is a `major` changeset (semver from 1.0; an `@internal` export may only gain within a major, since older siblings import it); every published package is in the one `fixed` group in `.changeset/config.json` (`check:deps`). A new server-side or Node-only entry point is added to the `noRestrictedImports` lists in `packages/contract/agent/ts-pf/compose.md` ("Browser bundles") and `packages/astro/agent/astro.md`.
- Matching `packages/<pkg>/agent/<pkg>.md` still matches public exports and names. The entry file `agent/ts-pf.md` catalog has a row per published package and the `ts-pf` stub description still names opt-in capabilities. `skills/README.md` lists every agent doc path. Published `package.json` files include npm `keywords` (shared family terms plus package-specific). `npm run check:skills`.
