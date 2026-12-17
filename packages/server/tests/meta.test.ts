import { procedure, router } from '@ts-pf/contract'
import { PFError } from '@ts-pf/protocol'
import {
  type CallInterceptor,
  createImplementer,
  createLocalClient,
  getProcedureMeta,
  lookupProcedure,
  type MiddlewareFn,
} from '@ts-pf/server'
import { describe, expect, it } from 'vitest'
import { z } from 'zod'

type ApiPolicy = { scopes: string[] }
type Ctx = { scopes: string[] }

// Shared policy lives on a base builder: every procedure built from it starts
// with this meta, and its own `.meta()` adds to it.
const locations = procedure.meta({ tags: ['locations'] })

const contract = router({
  health: procedure.output(z.string()),
  org: {
    locations: {
      list: locations
        .input(z.object({ limit: z.number() }))
        .output(z.array(z.string()))
        .meta({ api: { scopes: ['locations:read'] } }),
      create: locations
        .input(z.object({ name: z.string() }))
        .output(z.string())
        .meta({ api: { scopes: ['locations:write'] } }),
    },
  },
})

/** Fail closed: a procedure with no `api` policy is not callable. */
const enforcePolicy: MiddlewareFn<Ctx> = async ({ context, meta, next }) => {
  const policy = meta.api as ApiPolicy | undefined
  if (!policy) {
    throw new PFError({ code: 'FORBIDDEN', message: 'No policy', status: 403 })
  }
  if (!policy.scopes.every((scope) => context.scopes.includes(scope))) {
    throw new PFError({
      code: 'FORBIDDEN',
      message: 'Missing scope',
      status: 403,
    })
  }
  return next()
}

const impl = createImplementer(contract).$context<Ctx>()
const app = impl.use(enforcePolicy).router({
  health: impl.health.handler(() => 'ok'),
  org: {
    locations: {
      list: impl.org.locations.list.handler(() => ['HQ']),
      create: impl.org.locations.create.handler(({ input }) => input.name),
    },
  },
})

describe('procedure meta at run time', () => {
  it('lets one root middleware enforce each nested procedure’s policy, failing closed', async () => {
    const reader = createLocalClient(app, {
      context: { scopes: ['locations:read'] },
    })
    await expect(reader.org.locations.list({ limit: 1 })).resolves.toEqual([
      'HQ',
    ])
    await expect(
      reader.org.locations.create({ name: 'x' }),
    ).rejects.toMatchObject({ code: 'FORBIDDEN', message: 'Missing scope' })
    await expect(reader.health()).rejects.toMatchObject({
      code: 'FORBIDDEN',
      message: 'No policy',
    })
  })

  it('gives .use() the meta before the input check', async () => {
    const reader = createLocalClient(app, { context: { scopes: [] } })
    // Invalid input, but the policy refuses first: no VALIDATION.
    await expect(
      reader.org.locations.list({ limit: 'x' } as never),
    ).rejects.toMatchObject({ code: 'FORBIDDEN' })
  })

  it('passes the same frozen object to .use(), .useAfter(), interceptors, and getProcedureMeta', async () => {
    const seen: unknown[] = []
    const record: MiddlewareFn = async ({ meta, next }) => {
      seen.push(meta)
      return next()
    }
    const intercept: CallInterceptor = async ({ meta, next }) => {
      seen.push(meta)
      return next()
    }
    const plain = createImplementer(contract)
    const recorded = plain.use(record).router({
      health: plain.health.handler(() => 'ok'),
      org: {
        locations: {
          list: plain.org.locations.list
            .useAfter(async ({ meta, next }) => {
              seen.push(meta)
              return next()
            })
            .handler(() => []),
          create: plain.org.locations.create.handler(() => ''),
        },
      },
    })
    const client = createLocalClient(recorded, {
      context: {},
      interceptors: [intercept],
    })
    await client.org.locations.list({ limit: 1 })

    const list = lookupProcedure(recorded, ['org', 'locations', 'list'])
    expect(list).toBeDefined()
    const meta = getProcedureMeta(list as NonNullable<typeof list>)
    expect(meta).toBe(contract.org.locations.list['~pf'].meta)
    expect(meta).toEqual({
      tags: ['locations'],
      api: { scopes: ['locations:read'] },
    })
    expect(seen).toEqual([meta, meta, meta])
    for (const value of seen) {
      expect(value).toBe(meta)
    }
    expect(Object.isFrozen(meta)).toBe(true)
    expect(() => {
      ;(meta as Record<string, unknown>).api = { scopes: [] }
    }).toThrow(TypeError)
  })

  it('gives a procedure without .meta() an empty frozen object', async () => {
    const health = lookupProcedure(app, ['health'])
    const meta = getProcedureMeta(health as NonNullable<typeof health>)
    expect(meta).toEqual({})
    expect(Object.isFrozen(meta)).toBe(true)
  })
})
