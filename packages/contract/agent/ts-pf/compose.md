# ts-pf: compose and browser bundles

Read when you split a server into feature slices, ship two servers from one codebase, or need the lint rule that keeps server code out of browser bundles. Entry file: [`ts-pf.md`](../ts-pf.md).

## Compose

Feature slices own a contract and an implementation. A server nests them. Each client imports **that server's** contract only.

```ts
import { router } from '@ts-pf/contract'
import { createImplementer } from '@ts-pf/server'

export const contract = router({
  planet: planetContract,
  star: starContract,
  auth: authContract,
})

const impl = createImplementer(contract).$context<AppCtx>()
export const app = impl.router({
  planet: planetApp,
  star: starApp,
  auth: authApp,
})
```

`planetApp` is `createImplementer(planetContract).$context<AppCtx>().router({ ... })`. Shared `AppCtx` on every slice; `$context` does not merge, and `impl.router()` rejects a slice built with a different `$context`, a handler under the wrong key, or a missing / extra key, naming the key. Shared domain logic is plain functions, not a shared implementer.

Two servers (web vs mobile) are two composed contracts, not variants of one. Each server gets its own `createImplementer`. Pick procedures when the trees differ:

```ts
import { procedure, router } from '@ts-pf/contract'
import { createImplementer } from '@ts-pf/server'
import { createClient } from '@ts-pf/client'
import { FetchLink } from '@ts-pf/client-http'
import { z } from 'zod'

const users = router({
  list: procedure.output(z.array(UserRef)),
  listPopulated: procedure.output(z.array(UserPopulated)),
})
const usersImpl = createImplementer(users).$context<AppCtx>()
const usersApp = usersImpl.router({
  list: usersImpl.list.handler(listUsers),
  listPopulated: usersImpl.listPopulated.handler(listUsersPopulated),
})

const webContract = router({ users: router({ list: users.list }) })
const webImpl = createImplementer(webContract).$context<AppCtx>()
export const webApp = webImpl.router({ users: { list: usersApp.list } })
createClient<typeof webContract>(new FetchLink({ url: '/rpc' }))

const mobileContract = router({ users: router({ list: users.listPopulated }) })
const mobileImpl = createImplementer(mobileContract).$context<AppCtx>()
export const mobileApp = mobileImpl.router({
  users: { list: usersApp.listPopulated },
})
createClient<typeof mobileContract>(new FetchLink({ url: '/rpc' }))
```

No `mergeRouters`. No `compose()`. No lazy routers.

## Browser bundles

Browser UI code (client modules, islands) must not import a server-side or Node-only entry point. Ban them with a lint rule scoped to those directories (a server hosted in a Worker or extension background is server-side code, outside this scope). Biome (`biome.json`; adjust `includes`):

```json
{
  "overrides": [
    {
      "includes": ["src/client/**"],
      "linter": {
        "rules": {
          "style": {
            "noRestrictedImports": {
              "level": "error",
              "options": {
                "paths": {
                  "@ts-pf/server": "Server-side",
                  "@ts-pf/server-http": "Server-side",
                  "@ts-pf/message-server": "Server-side",
                  "@ts-pf/message-server/stdio": "Server-side (Node)",
                  "@ts-pf/astro/server": "Server-side",
                  "@ts-pf/mcp": "Server-side",
                  "@ts-pf/mcp/sdk": "Server-side",
                  "@ts-pf/message/stdio": "Node-only",
                  "@ts-pf/message-client/stdio": "Node-only",
                  "@ts-pf/codegen": "Node-only (build time)"
                }
              }
            }
          }
        }
      }
    }
  ]
}
```

ESLint: `no-restricted-imports` with the same names under `paths`. List exact names, not `patterns` globs: `@ts-pf/mcp/meta` (imported by contract files), `@ts-pf/astro`, and `@ts-pf/astro/client` stay allowed.
