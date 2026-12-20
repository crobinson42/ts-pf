# @ts-pf/mvc-kit

Opt-in mvc-kit helpers for a ts-pf **client**. You still write Resource methods. Requires **mvc-kit 4.9+** (`>=4.9.0 <6`; the suite runs on 5.0).

Install: `npm i @ts-pf/mvc-kit`

## Do

```ts no-check
import { bindClient, issuesToFieldErrors, taskIssues } from '@ts-pf/mvc-kit'
import { asResult } from '@ts-pf/client'
import { Resource } from 'mvc-kit'

class PlanetsResource extends Resource<Planet> {
  private rpc = bindClient(client, this)

  async loadById(id: number) {
    this.upsert(await this.rpc.planet.find({ id })) // throws PFError
  }
}

const result = await asResult(this.rpc.planet.create(input))
if (!result.ok && result.error.code === 'VALIDATION') {
  this.form.setErrors(issuesToFieldErrors(result.error.data.issues))
  // rethrow if you also want vm.async.submit.errorCode
}

// Or let submit throw, and read the failed task after it settles:
await this.submit().catch(() => {
  this.form.setErrors(issuesToFieldErrors(taskIssues(this.async.submit)))
})
```

Declared error `data`: read it at the call, keep it in state, rethrow.

```ts no-check
import { asResult } from '@ts-pf/client'
import type { InferContractInputs } from '@ts-pf/contract'
import { bindClient } from '@ts-pf/mvc-kit'
import { ViewModel } from 'mvc-kit'

// apply: .errors({ RateLimited: { status: 429, data: z.object({ retryAfterMs: z.number() }) } })
type ApplyInput = InferContractInputs<typeof contract>['apply']

class ApplyViewModel extends ViewModel<{ retryAfterMs: number | null }> {
  private rpc = bindClient(client, this)

  async submit(input: ApplyInput) {
    this.set({ retryAfterMs: null })
    const result = await asResult(this.rpc.apply(input))
    if (!result.ok) {
      if (result.error.code === 'RateLimited') {
        this.set({ retryAfterMs: result.error.data.retryAfterMs }) // number
      }
      throw result.error // the task still fails
    }
    return result.data
  }
}
```

`bindClient` injects `{ signal: host.disposeSignal }` at call time. A caller-provided `{ signal }` wins. Resource methods **throw** `PFError` (`errorCode === 'NOT_FOUND'`, not `'not_found'`). mvc-kit needs a numeric `status` to classify by `code`; `bindClient` supplies `400` when the transport does not carry one (message links, mid-stream failures, declared errors without `status`), so `errorCode` is the `PFError.code` on every `Link`. `asResult` without rethrow leaves `async.method.error` null. `taskIssues(task)` reads the `VALIDATION` issues off a failed task's `cause` (`[]` for any other cause); the code itself is `task.errorCode`. mvc-kit sets the task after the method's promise settles: read it from a View or a caller, never inside the method that threw.

Disposal aborts an in-flight bound call. With mvc-kit 4.11+, the cut-off call rejects to the caller with an abort error; `isAbortError` recognizes the error or one `.cause` level. mvc-kit still excludes that abort from the task's tracked error, so `async.method.error` and `errorCode` stay clear. Older supported mvc-kit versions resolve the cut-off call as `undefined` while keeping the same clean task state.

A task's `cause` is `unknown`, so there is no typed reader for a declared error's `data`: use `asResult` at the call, as above. The client does not validate `data`. The server validates it when the procedure (handler or middleware) throws a declared code, not when a `PFError` is thrown outside it (a server call interceptor, `HandlerPlugin.onRequest` / `onProcedure` / `onContext`, the context function).

`issuesToFieldErrors` keys each issue by the first segment of its path, since `FormModel` knows only top-level fields (`['address', 'city']` → `address`; first issue per field wins). For a nested object or array row with its own `FormModel`, pass `{ at: ['address'] }` or `{ at: ['items', i] }` to keep only the issues under that path, keyed relative to it. Give each form only keys it has as fields: an error on a key with no field keeps the form invalid, with nothing shown, until `clearErrors()` / `commit()` / `reset()`. Drop sub-form keys from the parent's errors (`const { address, ...own } = issuesToFieldErrors(issues)`).

## API

- `bindClient`, `DisposeSignalHost`
- `issuesToFieldErrors(issues, { at? })`, `IssuesToFieldErrorsOptions`
- `taskIssues(task)`

## Pair with

- Client: [`@ts-pf/client`](../../client/agent/client.md)
- Generated `Contract`: [`@ts-pf/codegen`](../../codegen/agent/codegen.md)
- Retry: `RetryPlugin` on `createClient`

## Don't

- Wrap Resource / `useLocal` / `useSingleton`.
- Throw `error.toJSON()` or wrap `PFError` in `HttpError` / `CodedError`.
- Map `NOT_FOUND` → `'not_found'`.
- Cast `task.cause` to read a declared error's `data` — use `asResult` at the call.
- `bindClient` the offline-kit outbox path — the outbox owns the signal.
