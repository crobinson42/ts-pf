# policy

Access policy declared per procedure in contract meta and enforced in one place. ts-pf stays policy-agnostic: it stores the `api` meta key and hands the procedure's meta to middleware, call interceptors, `HandlerPlugin.onProcedure`, and `catalog()`; the app decides what the key means.

## What it shows

Contract (`src/contract.ts`, `src/policy.ts`): each procedure states its policy with a typed helper, so a wrong shape is a compile error where the contract is written.

```ts no-check
list: procedure
  .input(z.object({ limit: z.number() }))
  .output(z.array(Location))
  .meta(api({ scopes: ['locations:read'], rateTier: 'standard' })),
```

Root middleware (`src/policy.ts`, `src/app.ts`): mounted once with `impl.use(enforcePolicy)`, it reads `meta` before the input check and **fails closed**: a procedure with no `api` policy (`debug` here) is refused, so a forgotten `.meta(api(...))` never opens an endpoint.

```ts no-check
export const enforcePolicy: MiddlewareFn<{ identity?: Identity }> = async ({
  context,
  meta,
  next,
}) => {
  const policy = meta.api as ApiPolicy | undefined
  if (!policy)
    throw new PFError({
      code: 'FORBIDDEN',
      message: 'No access policy',
      status: 403,
    })
  // ...compare policy.scopes with context.identity
  return next()
}
```

`FORBIDDEN` is an app code, not a protocol one, so it carries `status: 403` itself (undeclared app codes default to 400 over HTTP).

Pre-decode gate (`src/rate-tier-plugin.ts`, `src/server.ts`): `HandlerPlugin.onProcedure` runs after the procedure is found and before the body is read or the context factory runs, so a request over its tier's limit costs no body parse and no token lookup. It throws `PFError` `RATE_LIMITED` with `status: 429` so clients get an error envelope; a bare `Response` returned from `onProcedure` is sent as is, and a ts-pf client reads it as `INTERNAL` `Non-RPC response`. It is HTTP-only; the middleware is the boundary every transport runs.

## Run

Build the packages once from the repo root (`npm install && npm run build`), then in this folder:

```sh
npm test
```

## What the smoke test asserts

`tests/smoke.test.ts` calls the handler in-process through `FetchLink` and checks: a caller holding the declared scope gets data, and a `scopes: []` procedure answers anyone; a missing scope is `403 FORBIDDEN` naming the scope; a procedure with no policy is refused even for the admin token; an unauthorized call with invalid input is `FORBIDDEN`, not `VALIDATION` (meta is read before the input check); the third `strict` call inside a window is `RATE_LIMITED` / `429` to the client, and a raw request over the limit is answered without its body being read; `createLocalClient` hits the same middleware; and `getProcedureMeta` reads the policy back.
