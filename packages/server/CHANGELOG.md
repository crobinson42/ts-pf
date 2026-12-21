# @ts-pf/server

## 1.8.0

### Patch Changes

- Updated dependencies [[`1c841c9`](https://github.com/crobinson42/ts-pf/commit/1c841c9fd5d2be3459181f32c82669207878e64c)]:
  - @ts-pf/contract@1.8.0
  - @ts-pf/protocol@1.8.0

## 1.7.0

### Patch Changes

- Updated dependencies []:
  - @ts-pf/contract@1.7.0
  - @ts-pf/protocol@1.7.0

## 1.6.0

### Patch Changes

- Updated dependencies []:
  - @ts-pf/contract@1.6.0
  - @ts-pf/protocol@1.6.0

## 1.5.1

### Patch Changes

- Updated dependencies []:
  - @ts-pf/contract@1.5.1
  - @ts-pf/protocol@1.5.1

## 1.5.0

### Minor Changes

- [#106](https://github.com/crobinson42/ts-pf/pull/106) [`8d4166b`](https://github.com/crobinson42/ts-pf/commit/8d4166babd442666f59ee3d74081ff1006251c62) Thanks [@crobinson42](https://github.com/crobinson42)! - Procedure meta reaches every place that enforces policy, so one root middleware can enforce what each procedure declares in `.meta()`.
  
  - `@ts-pf/server`: middleware opts (`.use()`, before the input check, and `.useAfter()`) and the server `CallInterceptor` ctx carry `meta`, the procedure's contract meta. `getProcedureMeta(procedure)` and the `ProcedureMeta` type are new exports.
  - `@ts-pf/server-http`: `HandlerPlugin.onProcedure({ request, path, meta })` runs after lookup and before the body is read or the context factory runs. It can return a `Response` or throw a `PFError`.
  - `@ts-pf/mcp`: `McpCallInfo.tool` is `McpToolInfo` (`{ name, path, meta }`, new export) and is also set on the info a `.visible()` predicate gets, so one `all({ visible })` predicate can filter tools by meta.
  - `@ts-pf/contract`: the meta `.meta()` stores has its top level frozen (the object you pass is never frozen).
  
  Upgrading: a test that compares `McpCallInfo.tool` with an exact `toEqual({ name, path })` now also needs `meta`, and code that wrote to a procedure's stored meta now throws.
  
  `examples/policy` shows scopes enforced from meta in one root middleware that fails closed.

### Patch Changes

- Updated dependencies [[`8d4166b`](https://github.com/crobinson42/ts-pf/commit/8d4166babd442666f59ee3d74081ff1006251c62)]:
  - @ts-pf/contract@1.5.0
  - @ts-pf/protocol@1.5.0

## 1.4.1

### Patch Changes

- Updated dependencies []:
  - @ts-pf/contract@1.4.1
  - @ts-pf/protocol@1.4.1

## 1.4.0

### Patch Changes

- Updated dependencies [[`1c92c70`](https://github.com/crobinson42/ts-pf/commit/1c92c702bfad3329c38ebbe8846ca0c163b036a6)]:
  - @ts-pf/contract@1.4.0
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
  - @ts-pf/contract@1.3.0
  - @ts-pf/protocol@1.3.0

## 1.2.0

### Patch Changes

- Updated dependencies [[`be05391`](https://github.com/crobinson42/ts-pf/commit/be05391705889295283d9f63d6aa07324832d55d)]:
  - @ts-pf/contract@1.2.0
  - @ts-pf/protocol@1.2.0

## 1.1.5

### Patch Changes

- Updated dependencies []:
  - @ts-pf/contract@1.1.5
  - @ts-pf/protocol@1.1.5

## 1.1.4

### Patch Changes

- Updated dependencies []:
  - @ts-pf/contract@1.1.4
  - @ts-pf/protocol@1.1.4

## 1.1.3

### Patch Changes

- Updated dependencies []:
  - @ts-pf/contract@1.1.3
  - @ts-pf/protocol@1.1.3

## 1.1.2

### Patch Changes

- Updated dependencies []:
  - @ts-pf/contract@1.1.2
  - @ts-pf/protocol@1.1.2

## 1.1.1

### Patch Changes

- Updated dependencies []:
  - @ts-pf/contract@1.1.1
  - @ts-pf/protocol@1.1.1

## 1.1.0

### Patch Changes

- Updated dependencies []:
  - @ts-pf/contract@1.1.0
  - @ts-pf/protocol@1.1.0

## 1.0.2

### Patch Changes

- Updated dependencies []:
  - @ts-pf/contract@1.0.2
  - @ts-pf/protocol@1.0.2

## 1.0.1

### Patch Changes

- Updated dependencies []:
  - @ts-pf/contract@1.0.1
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
  - @ts-pf/contract@1.0.0
  - @ts-pf/protocol@1.0.0

## 0.7.0

### Patch Changes

- Updated dependencies []:
  - @ts-pf/contract@0.7.0
  - @ts-pf/protocol@0.7.0

## 0.6.1

### Patch Changes

- Updated dependencies [[`966f952`](https://github.com/crobinson42/ts-pf/commit/966f9520ad3a84e63c075775637eb56c909ad66d)]:
  - @ts-pf/contract@0.6.1
  - @ts-pf/protocol@0.6.1

## 0.6.0

### Patch Changes

- Updated dependencies [[`eeff84e`](https://github.com/crobinson42/ts-pf/commit/eeff84e41a400aed328b5f791bd706d06c407fa1)]:
  - @ts-pf/contract@0.6.0
  - @ts-pf/protocol@0.6.0

## 0.5.2

### Patch Changes

- [#64](https://github.com/crobinson42/ts-pf/pull/64) [`13e63db`](https://github.com/crobinson42/ts-pf/commit/13e63db9186f9fd093c2f934dec2cabcd35beef3) Thanks [@crobinson42](https://github.com/crobinson42)! - Type client input with the input schema's input type, so a `.default()` field is optional at the call site (`client.posts.create({ title })`) and a `.transform()` input takes its source type. Handlers and `.useAfter()` still receive the parsed output type. `ContractProcedure` gains a fifth type parameter, `TParsedInput` (defaults to `TInput`, so hand-written and codegen `ContractProcedure<I, O>` types are unchanged), and `InferContractProcedure` returns `parsedInput` beside `input`. `stream(item)` input items follow the same split. `@ts-pf/swr` keys use the caller input type. Type-only: no runtime or wire change.
- Updated dependencies [[`13e63db`](https://github.com/crobinson42/ts-pf/commit/13e63db9186f9fd093c2f934dec2cabcd35beef3)]:
  - @ts-pf/contract@0.5.2
  - @ts-pf/protocol@0.5.2

## 0.5.1

### Patch Changes

- Updated dependencies [[`6fca318`](https://github.com/crobinson42/ts-pf/commit/6fca3182b414f0223dd7d58b2d8f97f048692ce2)]:
  - @ts-pf/protocol@0.5.1
  - @ts-pf/contract@0.5.1

## 0.5.0

### Minor Changes

- [#59](https://github.com/crobinson42/ts-pf/pull/59) [`d47d657`](https://github.com/crobinson42/ts-pf/commit/d47d65766943cbbc02411f27961e8da3f93d33a9) Thanks [@crobinson42](https://github.com/crobinson42)! - A `PFError` thrown with a code the procedure declares on `.errors()` now gets the declared `status` when it has none, the same as `errors.CODE()`. Previously `throw new PFError({ code: 'Conflict' })` for a declared `{ Conflict: { status: 409 } }` was answered with HTTP 400. The finalized error keeps the thrown error's `cause`; an explicit `status` is kept, `message` is not filled, and undeclared codes are untouched. `status` is still transport metadata and never on the wire.

- [#59](https://github.com/crobinson42/ts-pf/pull/59) [`09140cd`](https://github.com/crobinson42/ts-pf/commit/09140cd8c927d04953479f9f56f3449b3a30459c) Thanks [@crobinson42](https://github.com/crobinson42)! - Server and catalog DX improvements.
  
  - `@ts-pf/server`: add `mapStreamErrors(value, fn)`. Wraps an async iterable so a throw during iteration is replaced by `fn(error)`, and returns any other value unchanged, so one `.use()` middleware can map domain errors to declared codes for unary and stream procedures alike (`return mapStreamErrors(await next(), mapError)`). Mapped errors still get the declared-error `data` check. The README and skill also document that middleware `next()` must be called at most once (use a `CallInterceptor` for retries), that the handler `signal` may be absent for in-process callers, and an auth-middleware-plus-narrowing-helper pattern for context keys middleware adds.
  - `@ts-pf/docs`: `docs('…')` is shorthand for `docs({ description: '…' })`. `catalog(contract, { requireDescription: true })` throws an error listing every catalog procedure without a `docs()` description or summary (default `false`).
  - `@ts-pf/server-http`: document that a `HandlerPlugin.onRequest` that throws a `PFError` is answered through the normal error path, e.g. `NOT_FOUND` for a procedure that should not be served over HTTP.
  - `@ts-pf/message-client`: the skill notes that a drain stall is always `INTERNAL` with a fixed message, distinct from app-defined error codes.
  - `@ts-pf/contract`: the hub skill shows the `docs('…')` shorthand.

- [#59](https://github.com/crobinson42/ts-pf/pull/59) [`7de78ce`](https://github.com/crobinson42/ts-pf/commit/7de78ce883a8e24801934ef7853f32850d0644ec) Thanks [@crobinson42](https://github.com/crobinson42)! - Export the pieces of the built-in input-validation failure for handlers that validate themselves (for example under `validation: { input: false }`): `toValidationIssues(issues)` from `@ts-pf/contract` turns Standard Schema issues into `ValidationIssue[]` with the same path normalization the built-in adapter applies, and `validationError(issues)` from `@ts-pf/server` builds the same `VALIDATION` `PFError` the input check throws. `runProcedure` and `@ts-pf/mcp` now build that error with `validationError` (output unchanged). The docs note that with `validation.input: false` the handler's `input` is the raw value although its type says parsed.

### Patch Changes

- [#59](https://github.com/crobinson42/ts-pf/pull/59) [`e81b871`](https://github.com/crobinson42/ts-pf/commit/e81b87125b359d488734273603bb313bdf00624a) Thanks [@crobinson42](https://github.com/crobinson42)! - Docs: evolving a contract and a domain error catalog recipe.
  
  - `@ts-pf/server`: the README and skill add a domain error catalog recipe to "Mapping domain errors": a code → message catalog owned by the domain layer, a status map where `null` means "not exposed to clients" (sent as `INTERNAL`), the client-facing error map derived from it for `procedure.errors()`, and a shared mapping middleware typed with `MiddlewareFn` that leaves non-domain errors unchanged and relies on the declared `status` being filled in.
  - `@ts-pf/contract`: the hub skill links the new "Evolving a contract" guide (safe vs breaking changes, catch-all branches for new error codes and enum values, deprecation, shared vs per-procedure error maps, catalog diffs in CI).

- [#59](https://github.com/crobinson42/ts-pf/pull/59) [`cdf1f66`](https://github.com/crobinson42/ts-pf/commit/cdf1f66d71cf7c0a726fc44743cc4e0411307798) Thanks [@crobinson42](https://github.com/crobinson42)! - Every published `@ts-pf/*` package now releases together on one version (a Changesets `fixed` group), starting with this release; that is why this package's version jumps. Keep all `@ts-pf/*` dependencies on the same version and update them together in one install command: internal dependencies are exact pins, so a mixed set installs duplicate copies of shared packages such as `@ts-pf/protocol`.
- Updated dependencies [[`e81b871`](https://github.com/crobinson42/ts-pf/commit/e81b87125b359d488734273603bb313bdf00624a), [`82fdd63`](https://github.com/crobinson42/ts-pf/commit/82fdd63d04e6732d96f8b792627bcaf69f569cf3), [`cdf1f66`](https://github.com/crobinson42/ts-pf/commit/cdf1f66d71cf7c0a726fc44743cc4e0411307798), [`26d42ca`](https://github.com/crobinson42/ts-pf/commit/26d42ca895f73451d81f6198f659acf8fcb0e7ee), [`a603b5c`](https://github.com/crobinson42/ts-pf/commit/a603b5cfec1d52d385d5fa7eab098d9415cb90dd), [`d772f61`](https://github.com/crobinson42/ts-pf/commit/d772f61b4c8c27b134c3f7185498bb94964d8b3e), [`09140cd`](https://github.com/crobinson42/ts-pf/commit/09140cd8c927d04953479f9f56f3449b3a30459c), [`c001422`](https://github.com/crobinson42/ts-pf/commit/c001422da0b1bc8d379cab560e4b83c19bf9fa60), [`675edb7`](https://github.com/crobinson42/ts-pf/commit/675edb75df8e400dfc70474b60989b59ff464375), [`e32afd5`](https://github.com/crobinson42/ts-pf/commit/e32afd5c369fea7e9e3b2a7b772546ab134df26c), [`7de78ce`](https://github.com/crobinson42/ts-pf/commit/7de78ce883a8e24801934ef7853f32850d0644ec)]:
  - @ts-pf/contract@0.5.0
  - @ts-pf/protocol@0.5.0

## 0.4.4

### Patch Changes

- Updated dependencies [[`44d5c83`](https://github.com/crobinson42/ts-pf/commit/44d5c8350d2370161fa092ee7725e860f0adbc2d)]:
  - @ts-pf/contract@0.2.4

## 0.4.3

### Patch Changes

- Updated dependencies [[`d061b89`](https://github.com/crobinson42/ts-pf/commit/d061b89e4819a3f39ca8fd7bbc33f0fd8ff3aee3)]:
  - @ts-pf/contract@0.2.3
  - @ts-pf/protocol@0.2.2

## 0.4.2

### Patch Changes

- [#24](https://github.com/crobinson42/ts-pf/pull/24) [`491a8c1`](https://github.com/crobinson42/ts-pf/commit/491a8c1146309caf305c8bc62c874e3a7aba3a05) Thanks [@crobinson42](https://github.com/crobinson42)! - Faster calls: the procedure runtime allocates less per call, and the `errors` factory is built once per error map and shared. Visible effect: that shared `errors` object is frozen, so assigning to it from a handler or middleware now throws instead of leaking into other calls.

- [#26](https://github.com/crobinson42/ts-pf/pull/26) [`0189e86`](https://github.com/crobinson42/ts-pf/commit/0189e865c581dc962cbe2f77d7bf3e5423178a01) Thanks [@crobinson42](https://github.com/crobinson42)! - Quote consumer skill `description` front matter so `npx skills experimental_sync` can install the skills. An unquoted `Triggers:` is invalid YAML, and the installer skipped every published skill.
- Updated dependencies [[`0189e86`](https://github.com/crobinson42/ts-pf/commit/0189e865c581dc962cbe2f77d7bf3e5423178a01)]:
  - @ts-pf/contract@0.2.2
  - @ts-pf/protocol@0.2.1

## 0.4.1

### Patch Changes

- Updated dependencies [[`a2b4bdc`](https://github.com/crobinson42/ts-pf/commit/a2b4bdcbf7a51eae2e8ad919dcb5f92abebcb3ea)]:
  - @ts-pf/contract@0.2.1

## 0.4.0

### Minor Changes

- [#5](https://github.com/crobinson42/ts-pf/pull/5) [`e7ccbb5`](https://github.com/crobinson42/ts-pf/commit/e7ccbb55b4431a10e8bd301cafc9eb21ff54984c) Thanks [@crobinson42](https://github.com/crobinson42)! - `impl.router()` now returns `ImplementedRouter<T, TCtx>` and every handler is an `ImplementedProcedure<TContract, TCtx>`: the contract procedure type and the `$context<C>()` type travel with the tree as phantom brands (optional, type-only members; the runtime shape is unchanged). Adapters read `TCtx` from the brand: `createLocalClient(app, { context })` now types `context` from it instead of `unknown`. Only the router-level brand is read: a tree not produced by `impl.router()` (a plain object of handlers, or a value annotated with the unparameterized `ImplementedRouter` / `ImplementedProcedure`) infers `unknown` even when its leaves are branded; use `impl.router()`, or pick procedures into a second `impl.router()` call, to keep the check. The brand members are declared `?: X | undefined`, so a mismatch is a plain TS2322 with a drill-down to the differing property rather than a TS2375 "consider adding undefined" under `exactOptionalPropertyTypes`. An implementer that never called `$context()` brands the tree with `object`, so a non-object `context` (a primitive, `null`, `undefined`) is rejected there.

  `impl.router()` is now `<I>(impl: I & RouterImplCheck<T, TCtx, I>)`. It rejects, naming the key: a missing key (`Missing implementation for "create"`), an extra key on a literal or a variable (`"list" is not in the contract`), a handler built from another procedure under this key (`star.find` in the `planet.find` slot), a slice built with a different `$context`, and a slice whose contract is a superset. Picked procedures (`{ list: usersApp.list }`) and same-`AppCtx` slices still compose; a slice that needs less context than the root provides is accepted. `ProcedureBuilder` gains a trailing `TContract` type parameter (default `unknown`), and `RouterImpl<T, TCtx = unknown>` now has branded leaves.

  Previously compiling code that can stop compiling, all of it intended: `createLocalClient(app, { context })` with a context that does not satisfy `$context<C>()`; `impl.router()` calls that nested a slice with a different `$context`, placed a handler under another procedure's key, or passed a variable with keys beyond the contract (the runtime already threw for extra and missing keys); and `expectTypeOf(find).toEqualTypeOf<ImplementedProcedure>()`-style exact-type assertions (`find` is now `ImplementedProcedure<typeof contract.planet.find, Ctx>`; `toExtend<ImplementedProcedure>()` holds).

- [#5](https://github.com/crobinson42/ts-pf/pull/5) [`d3498b5`](https://github.com/crobinson42/ts-pf/commit/d3498b57ed2d48b159b80f3c952e33a5824af77c) Thanks [@crobinson42](https://github.com/crobinson42)! - - A per-procedure `.use()` now accepts the same `MiddlewareFn<TCtx, unknown, unknown>` as `impl.use()`, so a middleware created with `impl.middleware(fn)` fits both `impl.use(mw)` and `impl.planet.find.use(mw)` (previously TS2345 on the output type, which forced inline functions). Inline `.use()` middleware now sees `next(): Promise<unknown>` instead of the procedure's output type; `.useAfter()` keeps the per-procedure input and output typing.

  - The `INTERNAL` `PFError` thrown for an output-schema failure (`validation.output: true`) carries the schema issues as `cause`, and the one thrown for invalid declared error `data` carries the original error as `cause`. `toJSON()` still omits `cause`, so the wire body is unchanged; a server log (for example `FetchHandler`'s default `console.error`) can now show why.
  - `lookupProcedure` reads own keys only (`Object.hasOwn`), so a path segment such as `constructor` or `__proto__` misses instead of reaching `Object.prototype` (the `isImplementedProcedure` guard already rejected those; this removes the walk).
  - Internal: `ContractShape` / `IsContractProcedure` derive from `@ts-pf/contract`'s new `InferContractProcedure`; `createImplementer`'s node factory is split into a router node (immutable) and a procedure node (short-lived builder) with the semantics documented; optional-field spreads use `defined()` from `@ts-pf/protocol`; the unused `assertContractProcedure` is removed from the source (it was never on the package index). `applyPlugins` and the two `next()` option types document ordering and merge-vs-replace semantics.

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

### Patch Changes

- [#5](https://github.com/crobinson42/ts-pf/pull/5) [`913b537`](https://github.com/crobinson42/ts-pf/commit/913b537ec8ef3f37720bd9312e4e4a836892b8b5) Thanks [@crobinson42](https://github.com/crobinson42)! - Docs only. READMEs that did not name every symbol in their skill's `## API` section gain a matching `API` list (`check:skills` now asserts it), and every fenced `ts` block in READMEs and skills now type-checks against `dist` (`check:snippets`): missing `procedure` / `z` / `catalog` / `spawn` / `FetchHandler` imports were added, Node-resolved relative imports carry `.js`, the server skill implements the whole example contract, and prose fragments are marked `no-check`.

- [#5](https://github.com/crobinson42/ts-pf/pull/5) [`d052cbd`](https://github.com/crobinson42/ts-pf/commit/d052cbdf650fa2a2d2dccbf3387b7184d57184fb) Thanks [@crobinson42](https://github.com/crobinson42)! - Declare `engines.node >=22` and ship the MIT `LICENSE` file in the tarball.

- [#5](https://github.com/crobinson42/ts-pf/pull/5) [`53aaa5a`](https://github.com/crobinson42/ts-pf/commit/53aaa5a33ffee876b237ef6a85744c99cd4aa7d1) Thanks [@crobinson42](https://github.com/crobinson42)! - Rewrite the package READMEs shown on npmjs.com: one-line role, the full install line, a role-specific server + client snippet, and absolute links to the root README and the package skill (the previous relative `../../README.md` link did not resolve on npm). The `ts-pf-client` skill now notes that `DedupePlugin` / `CachePlugin` key every unary call by default and shows `key` restricting them to reads.

- [#5](https://github.com/crobinson42/ts-pf/pull/5) [`1505305`](https://github.com/crobinson42/ts-pf/commit/1505305f3d5df3547f5746243aa710f6a6d835c7) Thanks [@crobinson42](https://github.com/crobinson42)! - `runProcedure` now builds the `.use()` → input check → `.useAfter()` → handler chain once per `next()` invocation, so a `CallInterceptor` that calls `next()` more than once concurrently (hedging, shadowing, a retry that does not await the first attempt) gives each run its own `input`, `context`, and `signal`. Previously the three were shared closure variables and a second `next({ input })` could overwrite what a still-running first `next()` was about to hand the handler. Interceptors that call `next()` once, or sequentially, behave exactly as before; no wire or public type change.

- [#5](https://github.com/crobinson42/ts-pf/pull/5) [`025c1c4`](https://github.com/crobinson42/ts-pf/commit/025c1c47ca5ec7484e2c3d388278c5fe8380c6e6) Thanks [@crobinson42](https://github.com/crobinson42)! - Internal refactor, no behaviour change: the "unknown throw becomes `INTERNAL`" mapping and the "is this a stream" predicate now come from `@ts-pf/protocol` (`toWireError`, `isAsyncIterable`) instead of a private copy in each package.

  - `@ts-pf/server-http` (`FetchHandler` error response), `@ts-pf/message-server` (`result` frames), `@ts-pf/stream` and `@ts-pf/sse` (in-band failure lines) encode failures with `toWireError`. The bytes on the wire are identical: `PFError` → `{ code, message, data? }`, anything else → `{ code: 'INTERNAL', message: 'Internal server error' }`. `onError` hooks and the default log still receive the original thrown value; HTTP status still comes from `httpStatus()`.
  - `@ts-pf/client` (`RetryPlugin`, `DedupePlugin`, `CachePlugin`) and `@ts-pf/server` (`DedupePlugin`, the `runProcedure` output wrap) use protocol `isAsyncIterable`. `@ts-pf/stream`, `@ts-pf/sse`, and `@ts-pf/message-server` compose it with the same `ReadableStream` exclusion they had before (a local `isItemStream`), so a `ReadableStream` is still a plain value, not a stream of items. `@ts-pf/swr` does not depend on `@ts-pf/protocol` and keeps a local copy (comment only). `@ts-pf/message-client` now depends on `@ts-pf/protocol` and composes the same `isItemStream` (see its own entry).

- Updated dependencies [[`f84277c`](https://github.com/crobinson42/ts-pf/commit/f84277c2d165088bc18fa1b8d4e795d46d836764), [`23f457e`](https://github.com/crobinson42/ts-pf/commit/23f457e4e47d5f39506034272b22c35417f11618), [`913b537`](https://github.com/crobinson42/ts-pf/commit/913b537ec8ef3f37720bd9312e4e4a836892b8b5), [`d052cbd`](https://github.com/crobinson42/ts-pf/commit/d052cbdf650fa2a2d2dccbf3387b7184d57184fb), [`5e5a998`](https://github.com/crobinson42/ts-pf/commit/5e5a99848231e36d8bfa1ef57db9169aee6d9750), [`fb03a52`](https://github.com/crobinson42/ts-pf/commit/fb03a52ac4e8d520cd6b30c24331af8069de9cd5), [`025c1c4`](https://github.com/crobinson42/ts-pf/commit/025c1c47ca5ec7484e2c3d388278c5fe8380c6e6), [`53aaa5a`](https://github.com/crobinson42/ts-pf/commit/53aaa5a33ffee876b237ef6a85744c99cd4aa7d1), [`3268bc4`](https://github.com/crobinson42/ts-pf/commit/3268bc4b3cb5b94ceb8e8cb6473b0d7785911b8d)]:
  - @ts-pf/contract@0.2.0
  - @ts-pf/protocol@0.2.0

## 0.3.1

### Patch Changes

- Updated dependencies [276aa9e]
  - @ts-pf/contract@0.1.5

## 0.3.0

### Minor Changes

- 8cf3711: Output schema checks, including stream output items, run only when `validation.output` is true. Input checks stay on unless `validation.input` is false. Parsed output (strip, defaults, transforms) is applied only when output checks are on.

### Patch Changes

- Updated dependencies [8cf3711]
  - @ts-pf/protocol@0.1.2
  - @ts-pf/contract@0.1.4

## 0.2.2

### Patch Changes

- Updated dependencies [615fd9c]
  - @ts-pf/contract@0.1.3

## 0.2.1

### Patch Changes

- 92c5262: Point package `exports` at `dist`. npm does not rewrite `publishConfig.exports`, so published tarballs previously resolved to missing `src/` files.
- Updated dependencies [92c5262]
  - @ts-pf/contract@0.1.2
  - @ts-pf/protocol@0.1.1

## 0.2.0

### Minor Changes

- 1070bfa: Nest slice contracts and finished implementations with `router({ planet: planetContract })` and `impl.router({ planet: planetApp })`. Procedure `path` follows the composed tree. Each server still exports one contract for clients.

### Patch Changes

- Updated dependencies [1070bfa]
  - @ts-pf/contract@0.1.1

## 0.1.0

### Patch Changes

- First stable `0.1.0` release. Exit Changesets pre mode and publish to the npm `latest` dist-tag.
- Updated dependencies
  - @ts-pf/contract@0.1.0
  - @ts-pf/protocol@0.1.0

## 0.1.0-beta.2

### Patch Changes

- e85f033: Add npm `keywords` on every published package so the family is discoverable (typescript, rpc, typesafe, contract-first) with per-package terms for the pipe or adapter.
- Updated dependencies [e85f033]
  - @ts-pf/contract@0.1.0-beta.2
  - @ts-pf/protocol@0.1.0-beta.2

## 0.1.0-beta.1

### Patch Changes

- Publish from GitHub Actions with npm trusted publishing (OIDC). No `NPM_TOKEN`.
- Updated dependencies
  - @ts-pf/contract@0.1.0-beta.1
  - @ts-pf/protocol@0.1.0-beta.1

## 0.1.0-beta.0

### Minor Changes

- 5ffff32: First public beta of the `@ts-pf` packages. Contract-first TypeScript RPC: one procedure model, Fetch and message adapters, and opt-in file, stream, SSE, docs, OpenAPI, codegen, SWR, and mvc-kit packages.

### Patch Changes

- 5ffff32: Ship a consumer agent skill with each package (`skills/ts-pf-<name>/SKILL.md`, plus hub `ts-pf-app` on `@ts-pf/contract`). After install or `npm update`: `npx skills experimental_sync -y`. Skills version with the package. Do not put this on a library `postinstall`.
- Updated dependencies [5ffff32]
- Updated dependencies [5ffff32]
  - @ts-pf/contract@0.1.0-beta.0
  - @ts-pf/protocol@0.1.0-beta.0
