import { procedure, router } from '@ts-pf/contract'
import { PFError } from '@ts-pf/protocol'
import { createImplementer } from '@ts-pf/server'
import { FetchHandler, type HandlerPlugin } from '@ts-pf/server-http'
import { describe, expect, it } from 'vitest'
import { z } from 'zod'

const contract = router({
  planet: {
    find: procedure
      .input(z.object({ id: z.number() }))
      .output(z.object({ id: z.number(), name: z.string() })),
  },
})

const impl = createImplementer(contract)
const app = impl.router({
  planet: {
    find: impl.planet.find.handler(async ({ input }) => ({
      id: input.id,
      name: 'Earth',
    })),
  },
})

function rpc(method = 'POST', body = JSON.stringify({ input: { id: 1 } })) {
  const init: RequestInit = {
    method,
    headers: { 'content-type': 'application/json', 'x-ts-pf-protocol': '1' },
  }
  if (method === 'POST') {
    init.body = body
  }
  return new Request('http://localhost/rpc/planet/find', init)
}

describe('HandlerPlugin lifecycle', () => {
  it('onRequest can short-circuit with a Response and still runs onResponse', async () => {
    const order: string[] = []
    const plugin: HandlerPlugin = {
      name: 'short',
      onRequest({ request }) {
        order.push(`req:${request.method}`)
        if (request.method === 'OPTIONS') {
          return new Response(null, { status: 204 })
        }
        return undefined
      },
      onResponse({ response }) {
        order.push(`res:${response.status}`)
        const headers = new Headers(response.headers)
        headers.set('x-plugin', '1')
        return new Response(response.body, { status: response.status, headers })
      },
    }
    const handler = new FetchHandler(app, { plugins: [plugin] })
    const result = await handler.handle(rpc('OPTIONS'), {
      prefix: '/rpc',
      context: {},
    })
    expect(result.matched).toBe(true)
    if (!result.matched) {
      throw new Error('expected match')
    }
    expect(result.response.status).toBe(204)
    expect(result.response.headers.get('x-plugin')).toBe('1')
    expect(order).toEqual(['req:OPTIONS', 'res:204'])
  })

  it('onResponse runs on 405 METHOD_NOT_ALLOWED', async () => {
    const plugin: HandlerPlugin = {
      name: 'headers',
      onResponse({ response }) {
        const headers = new Headers(response.headers)
        headers.set('x-plugin', '1')
        return new Response(response.body, { status: response.status, headers })
      },
    }
    const handler = new FetchHandler(app, { plugins: [plugin] })
    const result = await handler.handle(rpc('GET'), {
      prefix: '/rpc',
      context: {},
    })
    expect(result.matched).toBe(true)
    if (!result.matched) {
      throw new Error('expected match')
    }
    expect(result.response.status).toBe(405)
    expect(result.response.headers.get('x-plugin')).toBe('1')
  })

  it('onResponse runs on RPC errors', async () => {
    const plugin: HandlerPlugin = {
      name: 'headers',
      onResponse({ response }) {
        const headers = new Headers(response.headers)
        headers.set('x-plugin', '1')
        return new Response(response.body, { status: response.status, headers })
      },
    }
    const handler = new FetchHandler(app, { plugins: [plugin] })
    const result = await handler.handle(
      new Request('http://localhost/rpc/nope', {
        method: 'POST',
        body: '{}',
      }),
      { prefix: '/rpc', context: {} },
    )
    expect(result.matched).toBe(true)
    if (!result.matched) {
      throw new Error('expected match')
    }
    expect(result.response.status).toBe(404)
    expect(result.response.headers.get('x-plugin')).toBe('1')
  })

  it('onError runs on RPC errors before onResponse', async () => {
    const order: string[] = []
    const plugin: HandlerPlugin = {
      name: 'err',
      onError({ error }) {
        order.push(`err:${error instanceof Error ? error.message : 'unknown'}`)
      },
      onResponse({ response }) {
        order.push(`res:${response.status}`)
        return undefined
      },
    }
    const handler = new FetchHandler(app, { plugins: [plugin] })
    const result = await handler.handle(
      new Request('http://localhost/rpc/nope', {
        method: 'POST',
        body: '{}',
      }),
      { prefix: '/rpc', context: {} },
    )
    expect(result.matched).toBe(true)
    if (!result.matched) {
      throw new Error('expected match')
    }
    expect(result.response.status).toBe(404)
    expect(order).toEqual(['err:Procedure not found', 'res:404'])
  })

  it('onRequest can replace the Request before decode', async () => {
    const plugin: HandlerPlugin = {
      name: 'wrap',
      onRequest({ request }) {
        return new Request(request, {
          body: JSON.stringify({ input: { id: 7 } }),
          duplex: 'half',
        } as RequestInit & { duplex: 'half' })
      },
    }
    const handler = new FetchHandler(app, { plugins: [plugin] })
    const result = await handler.handle(
      rpc('POST', JSON.stringify({ input: { id: 1 } })),
      {
        prefix: '/rpc',
        context: {},
      },
    )
    expect(result.matched).toBe(true)
    if (!result.matched) {
      throw new Error('expected match')
    }
    expect(await result.response.json()).toEqual({
      ok: true,
      output: { id: 7, name: 'Earth' },
    })
  })

  it('onContext replaces context for the handler', async () => {
    const labeled = router({
      ping: procedure.output(z.string()),
    })
    const labeledImpl = createImplementer(labeled).$context<{ tag: string }>()
    const labeledApp = labeledImpl.router({
      ping: labeledImpl.ping.handler(async ({ context }) => context.tag),
    })
    const plugin: HandlerPlugin = {
      name: 'ctx',
      onContext({ context }) {
        return { ...(context as object), tag: 'from-plugin' }
      },
    }
    const handler = new FetchHandler(labeledApp, { plugins: [plugin] })
    const result = await handler.handle(
      new Request('http://localhost/rpc/ping', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: '{}',
      }),
      { prefix: '/rpc', context: { tag: 'from-user' } },
    )
    expect(result.matched).toBe(true)
    if (!result.matched) {
      throw new Error('expected match')
    }
    expect(await result.response.json()).toEqual({
      ok: true,
      output: 'from-plugin',
    })
  })

  it('a PFError thrown from onRequest answers like a protocol error', async () => {
    const seen: string[] = []
    const plugin: HandlerPlugin = {
      name: 'not-over-http',
      onRequest({ request }) {
        if (new URL(request.url).pathname === '/rpc/planet/find') {
          throw new PFError({
            code: 'NOT_FOUND',
            message: 'Procedure not found',
          })
        }
        return undefined
      },
      onError({ error }) {
        seen.push(`error:${(error as PFError).code}`)
      },
      onResponse({ response }) {
        seen.push(`res:${response.status}`)
        return undefined
      },
    }
    const handler = new FetchHandler(app, { plugins: [plugin] })
    const result = await handler.handle(rpc(), { prefix: '/rpc', context: {} })
    if (!result.matched) {
      throw new Error('expected match')
    }
    expect(result.response.status).toBe(404)
    expect(result.response.headers.get('x-ts-pf-protocol')).toBe('1')
    expect(await result.response.json()).toEqual({
      ok: false,
      error: { code: 'NOT_FOUND', message: 'Procedure not found' },
    })
    expect(seen).toEqual(['error:NOT_FOUND', 'res:404'])
  })

  it('does not run plugins when the prefix does not match', async () => {
    let called = false
    const plugin: HandlerPlugin = {
      name: 'x',
      onRequest() {
        called = true
        return undefined
      },
    }
    const handler = new FetchHandler(app, { plugins: [plugin] })
    const result = await handler.handle(
      new Request('http://localhost/health'),
      {
        prefix: '/rpc',
        context: {},
      },
    )
    expect(result.matched).toBe(false)
    expect(called).toBe(false)
  })
})

describe('HandlerPlugin.onProcedure', () => {
  const guarded = router({
    open: procedure.output(z.string()),
    locations: {
      list: procedure
        .input(z.object({ limit: z.number() }))
        .output(z.array(z.string()))
        .meta({ api: { rateTier: 'strict' } }),
    },
  })
  const gImpl = createImplementer(guarded)
  const gApp = gImpl.router({
    open: gImpl.open.handler(() => 'ok'),
    locations: { list: gImpl.locations.list.handler(() => ['HQ']) },
  })

  /** `bodyUsed` stays false while nothing has read the body. */
  function tracked(path: string) {
    const request = new Request(`http://localhost/rpc/${path}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{"input":{"limit":1}}',
    })
    return {
      request,
      read: {
        get body() {
          return request.bodyUsed
        },
      },
    }
  }

  const strictTier: HandlerPlugin = {
    name: 'strict-tier',
    onProcedure({ meta }) {
      const tier = (meta.api as { rateTier?: string } | undefined)?.rateTier
      return tier === 'strict'
        ? new Response('slow down', { status: 429 })
        : undefined
    },
  }

  it('refuses from meta before the body is read or the context factory runs', async () => {
    const seen: string[] = []
    const handler = new FetchHandler(gApp, {
      plugins: [
        strictTier,
        {
          name: 'after',
          onProcedure() {
            seen.push('later onProcedure')
            return undefined
          },
          onResponse({ response }) {
            seen.push(`res:${response.status}`)
            return undefined
          },
        },
      ],
    })
    const { request, read } = tracked('locations/list')
    const result = await handler.handle(request, {
      prefix: '/rpc',
      context: () => {
        seen.push('context')
        return {}
      },
    })
    expect(result.response?.status).toBe(429)
    expect(await result.response?.text()).toBe('slow down')
    expect(read.body).toBe(false)
    expect(seen).toEqual(['res:429'])
  })

  it('gets the path and the procedure meta, and lets other calls through', async () => {
    const calls: { path: readonly string[]; meta: unknown }[] = []
    const handler = new FetchHandler(gApp, {
      plugins: [
        {
          name: 'spy',
          onProcedure({ path, meta }) {
            calls.push({ path, meta })
            return undefined
          },
        },
      ],
    })
    const { request, read } = tracked('open')
    const result = await handler.handle(request, {
      prefix: '/rpc',
      context: {},
    })
    expect(result.response?.status).toBe(200)
    expect(read.body).toBe(true)
    expect(calls).toEqual([{ path: ['open'], meta: {} }])
    expect(calls[0]?.meta).toBe(guarded.open['~pf'].meta)
  })

  it('encodes a thrown PFError with its status, through onError', async () => {
    const errors: unknown[] = []
    const handler = new FetchHandler(gApp, {
      plugins: [
        {
          name: 'deny',
          onProcedure() {
            throw new PFError({
              code: 'FORBIDDEN',
              message: 'Missing scope',
              status: 403,
            })
          },
        },
      ],
      onError: (error) => {
        errors.push(error)
      },
    })
    const { request, read } = tracked('locations/list')
    const result = await handler.handle(request, {
      prefix: '/rpc',
      context: {},
    })
    expect(result.response?.status).toBe(403)
    expect(await result.response?.json()).toEqual({
      ok: false,
      error: { code: 'FORBIDDEN', message: 'Missing scope' },
    })
    expect(read.body).toBe(false)
    expect(errors).toHaveLength(1)
  })

  it('does not run for an unknown procedure', async () => {
    let called = false
    const handler = new FetchHandler(gApp, {
      plugins: [
        {
          name: 'x',
          onProcedure() {
            called = true
            return undefined
          },
        },
      ],
    })
    const { request } = tracked('missing')
    const result = await handler.handle(request, {
      prefix: '/rpc',
      context: {},
    })
    expect(result.response?.status).toBe(404)
    expect(called).toBe(false)
  })
})
