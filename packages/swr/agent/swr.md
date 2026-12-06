# @ts-pf/swr

Opt-in SWR helpers for a ts-pf **client**. You still call `useSWR` yourself.

Install: `npm i @ts-pf/swr` (peer `swr` 2, `>=2.2.0 <3`)

## Do

```ts
import { createSwr } from '@ts-pf/swr'
import useSWR from 'swr'

const swr = createSwr(client)
const { data, error } = useSWR(
  swr.planet.find.key({ input: { id: 123 } }),
  swr.planet.find.fetcher(),
)
```

Skip with a null key: `id ? swr.planet.find.key({ input: { id } }) : null`. Mutations: `useSWRMutation(swr.planet.list.key(), swr.planet.create.mutator())`. Pass `{ prefix: 'user' }` when two trees would share keys.

A procedure with `.expand()`: the callable and `.call` narrow per call, but `useSWR(key, fetcher())` data is the wide output, because SWR infers data from the fetcher and the fetcher cannot see the key's `populate` list. Pass a fetcher that calls the procedure instead: `useSWR(swr.posts.get.key({ input }), () => swr.posts.get(input))`, where `input` is the literal `{ id, populate: ['authorId'] }`, narrows. `InferExpandedOutput<typeof contract.posts.get, ['authorId']>` (`@ts-pf/contract`) names that type.

SWR `error` is the thrown `PFError`. Fetchers do not wrap `asResult`. Streams: `.subscriber()` / `.liveSubscriber()`.

## API

- `createSwr`
- procedure utils: `key`, `fetcher`, `mutator`, `matcher`, `subscriber`, `liveSubscriber`, `.call`

## Pair with

- Client: [`@ts-pf/client`](../../client/agent/client.md)
- Generated `Contract`: [`@ts-pf/codegen`](../../codegen/agent/codegen.md)
- Retry: `RetryPlugin` on `createClient`, not here

## Don't

- Wrap `useSWR` as `swr.planet.find.useSWR(input)`.
- TanStack Query.
- Switch RPC to GET or fold into `@ts-pf/client`.
