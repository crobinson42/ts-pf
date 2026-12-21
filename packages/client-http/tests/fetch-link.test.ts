import { asResult, createClient, isLocalFailure } from '@ts-pf/client'
import { FetchLink } from '@ts-pf/client-http'
import { procedure, router } from '@ts-pf/contract'
import { JsonCodec, PROTOCOL_HEADER } from '@ts-pf/http'
import { isPFError, PFError, PROTOCOL_VERSION } from '@ts-pf/protocol'
import { createImplementer } from '@ts-pf/server'
import { FetchHandler } from '@ts-pf/server-http'
import { describe, expect, expectTypeOf, it, vi } from 'vitest'
import { z } from 'zod'

const contract = router({
  planet: {
    list: procedure.output(
      z.array(z.object({ id: z.number(), name: z.string() })),
    ),
    find: procedure
      .input(z.object({ id: z.number() }))
      .output(z.object({ id: z.number(), name: z.string() }))
      .errors({
        NOT_FOUND: { status: 404, data: z.object({ id: z.number() }) },
      }),
  },
})

const impl = createImplementer(contract)
const app = impl.router({
  planet: {
    list: impl.planet.list.handler(async () => [{ id: 1, name: 'Earth' }]),
    find: impl.planet.find.handler(async ({ input, errors }) => {
      if (input.id < 0) {
        throw errors.NOT_FOUND({ id: input.id })
      }
      return { id: input.id, name: 'Earth' }
    }),
  },
})

const handler = new FetchHandler(app)

const fetchImpl: typeof fetch = async (input, init) => {
  const req = input instanceof Request ? input : new Request(input, init)
  const result = await handler.handle(req, { prefix: '/rpc', context: {} })
  if (!result.matched) {
    return new Response('not found', { status: 404 })
  }
  return result.response
}

describe('createClient', () => {
  const client = createClient<typeof contract>(
    new FetchLink({ url: 'http://localhost/rpc', fetch: fetchImpl }),
  )

  it('calls a procedure over Fetch', async () => {
    expect(await client.planet.find({ id: 1 })).toEqual({
      id: 1,
      name: 'Earth',
    })
  })

  it('calls a no-input procedure', async () => {
    expect(await client.planet.list()).toEqual([{ id: 1, name: 'Earth' }])
  })

  it('passes AbortSignal on the request', async () => {
    const controller = new AbortController()
    let seen: AbortSignal | undefined
    const withSignal = createClient<typeof contract>(
      new FetchLink({
        url: 'http://localhost/rpc',
        fetch: async (input, init) => {
          const req =
            input instanceof Request ? input : new Request(input, init)
          seen = req.signal
          return fetchImpl(req)
        },
      }),
    )
    await withSignal.planet.find({ id: 1 }, { signal: controller.signal })
    expect(seen).toBeDefined()
    controller.abort()
    expect(seen?.aborted).toBe(true)
  })

  it('rejects with PFError', async () => {
    await expect(client.planet.find({ id: -1 })).rejects.toSatisfy(isPFError)
  })

  it('sets status from the HTTP response on declared errors', async () => {
    await expect(client.planet.find({ id: -1 })).rejects.toMatchObject({
      code: 'NOT_FOUND',
      status: 404,
      data: { id: -1 },
    })
  })

  it('rethrows PFError from decodeResponse', async () => {
    const inner = new JsonCodec()
    const clientWithCodec = createClient<typeof contract>(
      new FetchLink({
        url: 'http://localhost/rpc',
        fetch: fetchImpl,
        codec: {
          encodeRequest: (req) => inner.encodeRequest(req),
          decodeRequest: (source) => inner.decodeRequest(source),
          encodeSuccess: (output) => inner.encodeSuccess(output),
          encodeFailure: (error) => inner.encodeFailure(error),
          decodeResponse: async () => {
            throw new PFError({
              code: 'BAD_REQUEST',
              status: 400,
              message: 'malformed stream',
            })
          },
        },
      }),
    )
    await expect(clientWithCodec.planet.list()).rejects.toMatchObject({
      code: 'BAD_REQUEST',
      status: 400,
      message: 'malformed stream',
    })
  })

  it('maps fetch throws to INTERNAL status 0 and keeps cause', async () => {
    const syscall = new Error('connect ECONNREFUSED 127.0.0.1:80')
    const fetchError = new TypeError('fetch failed')
    fetchError.cause = syscall
    const offline = createClient<typeof contract>(
      new FetchLink({
        url: 'http://localhost/rpc',
        fetch: async () => {
          throw fetchError
        },
      }),
    )
    await expect(offline.planet.list()).rejects.toSatisfy((error: unknown) => {
      expect(isLocalFailure(error)).toBe(true)
      if (!isLocalFailure(error)) {
        return false
      }
      expect(error.code).toBe('INTERNAL')
      expect(error.message).toBe('fetch failed')
      expect(error.cause).toBe(fetchError)
      return true
    })
  })

  it('maps abort to INTERNAL status 0 with message Request aborted', async () => {
    const abortError = new DOMException(
      'This operation was aborted.',
      'AbortError',
    )
    const ac = new AbortController()
    ac.abort()
    const aborted = createClient<typeof contract>(
      new FetchLink({
        url: 'http://localhost/rpc',
        fetch: async () => {
          throw abortError
        },
      }),
    )
    await expect(aborted.planet.list({ signal: ac.signal })).rejects.toSatisfy(
      (error: unknown) => {
        expect(isLocalFailure(error)).toBe(true)
        if (!isLocalFailure(error)) {
          return false
        }
        expect(error.message).toBe('Request aborted')
        expect(error.cause).toBe(abortError)
        return true
      },
    )
  })

  it('wraps non-RPC HTTP bodies as INTERNAL with the HTTP status', async () => {
    const proxy = createClient<typeof contract>(
      new FetchLink({
        url: 'http://localhost/rpc',
        fetch: async () =>
          new Response('<html>Bad Gateway</html>', {
            status: 502,
            headers: { 'content-type': 'text/html' },
          }),
      }),
    )
    await expect(proxy.planet.list()).rejects.toSatisfy((error: unknown) => {
      expect(isPFError(error)).toBe(true)
      if (!isPFError(error)) {
        return false
      }
      expect(error.code).toBe('INTERNAL')
      expect(error.status).toBe(502)
      expect(error.message).toBe('Non-RPC response (HTTP 502)')
      expect(isLocalFailure(error)).toBe(false)
      expect(isPFError(error.cause)).toBe(true)
      return true
    })
  })

  it('rethrows codec PFError when x-ts-pf-protocol is present', async () => {
    const broken = createClient<typeof contract>(
      new FetchLink({
        url: 'http://localhost/rpc',
        fetch: async () =>
          new Response('not-json', {
            status: 500,
            headers: {
              'content-type': 'application/json',
              [PROTOCOL_HEADER]: PROTOCOL_VERSION,
            },
          }),
      }),
    )
    await expect(broken.planet.list()).rejects.toMatchObject({
      code: 'BAD_REQUEST',
      status: 400,
      message: 'Invalid JSON',
    })
  })

  it('rejects another protocol major as INTERNAL without reading the body', async () => {
    const response = new Response('{"v2":true}', {
      status: 200,
      headers: {
        'content-type': 'application/json',
        [PROTOCOL_HEADER]: '2',
      },
    })
    const text = vi.spyOn(response, 'text')
    const formData = vi.spyOn(response, 'formData')
    const future = createClient<typeof contract>(
      new FetchLink({
        url: 'http://localhost/rpc',
        fetch: async () => response,
      }),
    )
    await expect(future.planet.list()).rejects.toSatisfy((error: unknown) => {
      expect(isPFError(error)).toBe(true)
      if (!isPFError(error)) {
        return false
      }
      expect(error.code).toBe('INTERNAL')
      expect(error.status).toBe(200)
      expect(error.message).toBe(
        'Unsupported protocol version (x-ts-pf-protocol: 2)',
      )
      expect(error.cause).toBe(response)
      expect(isLocalFailure(error)).toBe(false)
      return true
    })
    expect(text).not.toHaveBeenCalled()
    expect(formData).not.toHaveBeenCalled()
    expect(response.bodyUsed).toBe(false)
  })

  it('decodes a response whose protocol header has surrounding whitespace', async () => {
    const padded = createClient<typeof contract>(
      new FetchLink({
        url: 'http://localhost/rpc',
        fetch: async () =>
          new Response(JSON.stringify({ ok: true, output: [] }), {
            headers: {
              'content-type': 'application/json',
              [PROTOCOL_HEADER]: ` ${PROTOCOL_VERSION} `,
            },
          }),
      }),
    )
    expect(await padded.planet.list()).toEqual([])
  })

  it('still rethrows a PFError thrown by a Fetch interceptor', async () => {
    const thrown = new PFError({ code: 'UNAUTHORIZED', status: 401 })
    const guarded = createClient<typeof contract>(
      new FetchLink({
        url: 'http://localhost/rpc',
        fetch: fetchImpl,
        interceptors: [
          async () => {
            throw thrown
          },
        ],
      }),
    )
    await expect(guarded.planet.list()).rejects.toBe(thrown)
  })

  it('rethrows a PFError from another copy of @ts-pf/protocol', async () => {
    vi.resetModules()
    const copy = await import('@ts-pf/protocol')
    expect(copy.PFError).not.toBe(PFError)
    const thrown = new copy.PFError({ code: 'UNAUTHORIZED', status: 401 })
    const guarded = createClient<typeof contract>(
      new FetchLink({
        url: 'http://localhost/rpc',
        fetch: fetchImpl,
        interceptors: [
          async () => {
            throw thrown
          },
        ],
      }),
    )
    const error = await guarded.planet.list().catch((e: unknown) => e)
    expect(error).toBe(thrown)
    expect(isLocalFailure(error)).toBe(false)
  })

  it('asResult() returns a result union', async () => {
    const result = await asResult(client.planet.find({ id: -1 }))
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.error.code).toBe('NOT_FOUND')
    }
  })

  it('asResult preserves ClientError narrowing', async () => {
    const result = await asResult(client.planet.find({ id: -1 }))
    expect(result.ok).toBe(false)
    if (!result.ok && result.error.code === 'NOT_FOUND') {
      expectTypeOf(result.error.data).toEqualTypeOf<{ id: number }>()
      expect(result.error.data).toEqual({ id: -1 })
    }
  })

  it('adds interceptor headers', async () => {
    const seen: string[] = []
    const clientWithHeader = createClient<typeof contract>(
      new FetchLink({
        url: 'http://localhost/rpc/',
        fetch: async (input, init) => {
          const req =
            input instanceof Request ? input : new Request(input, init)
          seen.push(req.headers.get('x-test') ?? '')
          return fetchImpl(req)
        },
        interceptors: [
          async ({ next, request }) => {
            request.headers.set('x-test', '1')
            return next(request)
          },
        ],
      }),
    )
    await clientWithHeader.planet.list()
    expect(seen).toEqual(['1'])
  })

  it('calls fetch with only a Request, with its own headers and the headers option', async () => {
    let token = 0
    const seen = vi.fn((...args: Parameters<typeof fetch>) =>
      fetchImpl(...args),
    )
    const withHeaders = createClient<typeof contract>(
      new FetchLink({
        url: 'http://localhost/rpc',
        fetch: seen,
        headers: async () => ({ authorization: `Bearer ${++token}` }),
      }),
    )
    await withHeaders.planet.list()
    await withHeaders.planet.list()
    for (const [i, args] of seen.mock.calls.entries()) {
      expect(args).toEqual([expect.any(Request)])
      const { headers } = args[0] as Request
      expect(headers.get('authorization')).toBe(`Bearer ${i + 1}`)
      expect(headers.get('content-type')).toBe('application/json')
      expect(headers.get(PROTOCOL_HEADER)).toBe(PROTOCOL_VERSION)
    }
    expect(seen).toHaveBeenCalledTimes(2)
  })

  it('keeps its own content-type and protocol headers over the headers option', async () => {
    let sent: Request | undefined
    const conflicting = createClient<typeof contract>(
      new FetchLink({
        url: 'http://localhost/rpc',
        fetch: async (request) => {
          sent = request as Request
          return fetchImpl(request)
        },
        headers: {
          'x-app': '1',
          'content-type': 'text/plain',
          [PROTOCOL_HEADER]: '2',
        },
      }),
    )
    await conflicting.planet.list()
    expect(sent?.headers.get('x-app')).toBe('1')
    expect(sent?.headers.get('content-type')).toBe('application/json')
    expect(sent?.headers.get(PROTOCOL_HEADER)).toBe(PROTOCOL_VERSION)
  })

  it('does not invoke fetch with FetchLink as this', async () => {
    const fetchImplBound: typeof fetch = async function (
      this: unknown,
      input,
      init,
    ) {
      if (this !== undefined && this !== globalThis) {
        throw new TypeError(
          "Failed to execute 'fetch' on 'Window': Illegal invocation",
        )
      }
      return fetchImpl(input, init)
    }
    const browserish = createClient<typeof contract>(
      new FetchLink({
        url: 'http://localhost/rpc',
        fetch: fetchImplBound,
      }),
    )
    await expect(browserish.planet.list()).resolves.toEqual([
      { id: 1, name: 'Earth' },
    ])
  })
})

describe('baseUrl', () => {
  const ok = () =>
    new Response(JSON.stringify({ ok: true, output: [] }), {
      headers: {
        'content-type': 'application/json',
        [PROTOCOL_HEADER]: PROTOCOL_VERSION,
      },
    })

  async function urlSent(opts: {
    url: string
    baseUrl?: string | URL
  }): Promise<string> {
    let seen: string | undefined
    const link = new FetchLink({
      ...opts,
      fetch: async (input) => {
        seen = (input as Request).url
        return ok()
      },
    })
    await link.call(['planet', 'list'], undefined)
    if (seen === undefined) {
      throw new Error('fetch was not called')
    }
    return seen
  }

  it('resolves a relative url against baseUrl', async () => {
    expect(
      await urlSent({ url: '/rpc', baseUrl: 'http://localhost:3000' }),
    ).toBe('http://localhost:3000/rpc/planet/list')
  })

  it('accepts a URL object as baseUrl', async () => {
    expect(
      await urlSent({ url: '/rpc', baseUrl: new URL('http://localhost:3000') }),
    ).toBe('http://localhost:3000/rpc/planet/list')
  })

  it('ignores baseUrl when url is absolute', async () => {
    expect(
      await urlSent({
        url: 'https://api.example.com/rpc',
        baseUrl: 'http://localhost:3000',
      }),
    ).toBe('https://api.example.com/rpc/planet/list')
  })

  it('does not validate baseUrl when url is absolute', async () => {
    expect(
      await urlSent({ url: 'http://localhost/rpc', baseUrl: 'not a url' }),
    ).toBe('http://localhost/rpc/planet/list')
  })

  it('resolves a root-relative url against the origin, not the base path', async () => {
    expect(await urlSent({ url: '/rpc', baseUrl: 'https://h/app/' })).toBe(
      'https://h/rpc/planet/list',
    )
  })

  it('resolves a path-relative url against the base path', async () => {
    expect(await urlSent({ url: 'rpc', baseUrl: 'https://h/app/' })).toBe(
      'https://h/app/rpc/planet/list',
    )
  })

  it('throws TypeError at construction for a malformed baseUrl', () => {
    expect(() => new FetchLink({ url: '/rpc', baseUrl: 'not a url' })).toThrow(
      TypeError,
    )
    expect(() => new FetchLink({ url: '/rpc', baseUrl: '/app' })).toThrow(
      TypeError,
    )
  })

  it('keeps a relative url unresolved without baseUrl', async () => {
    const fetchSpy = vi.fn(async () => ok())
    const link = new FetchLink({ url: '/rpc', fetch: fetchSpy })
    await expect(link.call(['planet', 'list'], undefined)).rejects.toThrow(
      TypeError,
    )
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('hands interceptors a Request with the absolute url', async () => {
    let seen: string | undefined
    const link = new FetchLink({
      url: '/rpc',
      baseUrl: 'http://localhost:3000',
      fetch: async () => ok(),
      interceptors: [
        ({ request, next }) => {
          seen = request.url
          return next()
        },
      ],
    })
    await link.call(['planet', 'list'], undefined)
    expect(seen).toBe('http://localhost:3000/rpc/planet/list')
  })
})

describe('isLocalFailure', () => {
  it('is true only for PFError with local true', () => {
    expect(
      isLocalFailure(new PFError({ code: 'INTERNAL', status: 0, local: true })),
    ).toBe(true)
    expect(isLocalFailure(new PFError({ code: 'INTERNAL', status: 0 }))).toBe(
      false,
    )
    expect(isLocalFailure(new PFError({ code: 'INTERNAL', status: 500 }))).toBe(
      false,
    )
    expect(
      isLocalFailure(new PFError({ code: 'NOT_FOUND', status: 404 })),
    ).toBe(false)
    expect(isLocalFailure(new Error('fetch failed'))).toBe(false)
  })

  it('narrows local to true', () => {
    const error: unknown = new PFError({
      code: 'INTERNAL',
      status: 0,
      local: true,
      message: 'fetch failed',
    })
    if (isLocalFailure(error)) {
      expectTypeOf(error.local).toEqualTypeOf<true>()
      expectTypeOf(error.code).toEqualTypeOf<string>()
    }
  })
})
