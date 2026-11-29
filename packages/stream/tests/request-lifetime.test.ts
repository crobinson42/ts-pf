import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { setFlagsFromString } from 'node:v8'
import { runInNewContext } from 'node:vm'
import { createClient } from '@ts-pf/client'
import { type FetchInterceptor, FetchLink } from '@ts-pf/client-http'
import { procedure, router } from '@ts-pf/contract'
import { createImplementer } from '@ts-pf/server'
import {
  FetchHandler,
  type HandlerPlugin,
  RequestLimitPlugin,
} from '@ts-pf/server-http'
import { SseCodec, StreamCodec, stream } from '@ts-pf/stream'
import { describe, expect, it, vi } from 'vitest'
import { z } from 'zod'

// `gc()` without a process-wide --expose-gc.
setFlagsFromString('--expose-gc')
const gc = runInNewContext('gc') as () => void

const tick = () => new Promise((resolve) => setTimeout(resolve, 10))

async function collectGarbage(): Promise<void> {
  for (let i = 0; i < 8; i++) {
    gc()
    await tick()
  }
}

const contract = router({ watch: procedure.output(stream(z.number())) })

/** A custom plugin that wraps the request the way the server-http skill says to. */
function wrapPlugin(): HandlerPlugin {
  return {
    name: 'wrap',
    onRequest: ({ request }) =>
      new Request(request.url, {
        method: request.method,
        headers: request.headers,
        signal: request.signal,
        body: request.body,
        duplex: 'half',
      } as RequestInit & { duplex: 'half' }),
  }
}

/**
 * Opens a stream that yields once, then waits forever. Only what a host keeps
 * comes back: the abort controller behind its request and the body reader,
 * plus the request itself when `keepRequest` is set.
 */
async function openStream(options: {
  codec: StreamCodec | SseCodec
  plugins: HandlerPlugin[]
  keepRequest: boolean
}) {
  const aborted = vi.fn()
  const impl = createImplementer(contract)
  const app = impl.router({
    watch: impl.watch.handler(async function* ({ signal }) {
      signal?.addEventListener('abort', () => aborted(), { once: true })
      yield 1
      await new Promise(() => {})
    }),
  })
  const handler = new FetchHandler(app, {
    codec: options.codec,
    plugins: options.plugins,
  })
  const controller = new AbortController()
  const request = new Request('http://localhost/rpc/watch', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: '{}',
    signal: controller.signal,
  })
  const { response } = await handler.handle(request, {
    prefix: '/rpc',
    context: {},
  })
  const reader = response?.body?.getReader()
  await reader?.read()
  return {
    aborted,
    controller,
    reader,
    request: options.keepRequest ? request : undefined,
  }
}

const pluginCases: Array<[string, () => HandlerPlugin[]]> = [
  ['no plugin', () => []],
  ['RequestLimitPlugin', () => [new RequestLimitPlugin({ maxBodySize: 1024 })]],
  ['a custom wrapping plugin', () => [wrapPlugin()]],
  [
    'two wrapping plugins',
    () => [new RequestLimitPlugin({ maxBodySize: 1024 }), wrapPlugin()],
  ],
  [
    'a wrapping plugin, then one that returns the request it was given',
    () => [wrapPlugin(), { name: 'same', onRequest: ({ request }) => request }],
  ],
  [
    'a wrapping plugin and one that rebuilds the response',
    () => [
      wrapPlugin(),
      {
        name: 'rebuild',
        onResponse: ({ response }) => new Response(response.body, response),
      },
    ],
  ],
]

describe.each([
  ['SseCodec', () => new SseCodec()],
  ['StreamCodec', () => new StreamCodec()],
])('request abort reaches a streaming handler after GC (%s)', (_, codec) => {
  describe.each(pluginCases)('%s', (_name, plugins) => {
    it.each([
      ['keeps', true],
      ['drops', false],
    ])('when the host %s its request', async (_verb, keepRequest) => {
      const host = await openStream({
        codec: codec(),
        plugins: plugins(),
        keepRequest,
      })
      await collectGarbage()
      host.controller.abort()
      await tick()
      expect(host.aborted).toHaveBeenCalledTimes(1)
      // Read after the abort, so these stay reachable across the GC.
      expect(host.reader).toBeDefined()
      expect(host.request !== undefined).toBe(keepRequest)
      await host.reader?.cancel()
    })
  })
})

/** Sends response headers and one chunk, then leaves the response open. */
async function openEndedServer(contentType: string, chunk: string) {
  const closed = vi.fn()
  const server = createServer((req, res) => {
    req.resume()
    res.on('close', closed)
    res.writeHead(200, { 'content-type': contentType })
    res.write(chunk)
  })
  await new Promise<void>((resolve) =>
    server.listen(0, '127.0.0.1', () => resolve()),
  )
  const { port } = server.address() as AddressInfo
  return {
    url: `http://127.0.0.1:${port}/rpc`,
    closed,
    stop: () => {
      server.closeAllConnections()
      server.close()
    },
  }
}

const interceptorCases: Array<[string, FetchInterceptor[]]> = [
  ['no interceptor', []],
  [
    'two replacing interceptors',
    [
      ({ request, next }) => next(new Request(request)),
      ({ request, next }) => next(new Request(request)),
    ],
  ],
  [
    'a replacing interceptor, then one that passes its request on',
    [
      ({ request, next }) => next(new Request(request)),
      ({ request, next }) => next(request),
    ],
  ],
]

describe('a caller abort reaches a FetchLink response after GC', () => {
  describe.each([
    [
      'SseCodec',
      () => new SseCodec(),
      'text/event-stream',
      'event: message\ndata: {"ok":true,"output":1}\n\n',
    ],
    [
      'StreamCodec',
      () => new StreamCodec(),
      'application/jsonl',
      '{"ok":true,"output":1}\n',
    ],
  ])('%s stream', (_codec, codec, contentType, chunk) => {
    it.each(interceptorCases)('%s', async (_name, interceptors) => {
      const server = await openEndedServer(contentType, chunk)
      try {
        const client = createClient<typeof contract>(
          new FetchLink({ url: server.url, codec: codec(), interceptors }),
        )
        const controller = new AbortController()
        const items = await client.watch({ signal: controller.signal })
        const iterator = items[Symbol.asyncIterator]()
        expect(await iterator.next()).toEqual({ done: false, value: 1 })
        const ended = vi.fn()
        iterator.next().then(ended, ended)

        await collectGarbage()
        expect(ended).not.toHaveBeenCalled()
        controller.abort()
        await vi.waitFor(() => {
          expect(ended).toHaveBeenCalledTimes(1)
          expect(server.closed).toHaveBeenCalledTimes(1)
        })
      } finally {
        server.stop()
      }
    })
  })

  // `JsonCodec` (`streams: false`) reads any content type; this stands in for
  // a `MultipartCodec` download.
  it('a download read by a codec that cannot stream', async () => {
    const server = await openEndedServer('multipart/form-data', 'x')
    const responded = vi.fn()
    try {
      const link = new FetchLink({
        url: server.url,
        interceptors: [
          async ({ request, next }) => {
            const response = await next(new Request(request))
            responded()
            return response
          },
        ],
      })
      const controller = new AbortController()
      const ended = vi.fn()
      link.call(['watch'], undefined, controller.signal).then(ended, ended)
      await vi.waitFor(() => expect(responded).toHaveBeenCalledTimes(1))

      await collectGarbage()
      expect(ended).not.toHaveBeenCalled()
      controller.abort()
      await vi.waitFor(() => {
        expect(ended).toHaveBeenCalledTimes(1)
        expect(server.closed).toHaveBeenCalledTimes(1)
      })
    } finally {
      server.stop()
    }
  })
})

it('FetchLink accepts a fetch whose response body is not a ReadableStream', async () => {
  const response = {
    status: 200,
    headers: new Headers({ 'content-type': 'text/plain' }),
    body: '{"ok":true,"output":1}',
    text: async () => '{"ok":true,"output":1}',
  }
  const link = new FetchLink({
    url: 'http://localhost/rpc',
    fetch: async () => response as unknown as Response,
  })
  expect(await link.call(['watch'], undefined)).toBe(1)
})
