import { createClient } from '@ts-pf/client'
import { type FetchInterceptor, FetchLink } from '@ts-pf/client-http'
import { procedure, router } from '@ts-pf/contract'
import { createImplementer } from '@ts-pf/server'
import { FetchHandler } from '@ts-pf/server-http'
import { SseCodec, StreamCodec, stream } from '@ts-pf/stream'
import { describe, expect, it, vi } from 'vitest'
import { z } from 'zod'

const contract = router({ ticks: procedure.output(stream(z.number())) })

/** An endless hand-written stream, so `return()` always reaches it. */
function setup(
  codec: StreamCodec | SseCodec,
  interceptors: FetchInterceptor[] = [],
) {
  const returned = vi.fn()
  const impl = createImplementer(contract)
  const app = impl.router({
    ticks: impl.ticks.handler(async () => {
      let n = 0
      return {
        [Symbol.asyncIterator]: () => ({
          next: async () => ({ done: false as const, value: n++ }),
          return: async () => {
            returned()
            return { done: true as const, value: undefined }
          },
        }),
      }
    }),
  })
  const handler = new FetchHandler(app, { codec })
  const client = createClient<typeof contract>(
    new FetchLink({
      url: 'http://localhost/rpc',
      codec,
      interceptors,
      fetch: async (input, init) => {
        const result = await handler.handle(new Request(input, init), {
          prefix: '/rpc',
          context: {},
        })
        if (!result.matched) {
          throw new Error('expected match')
        }
        return result.response
      },
    }),
  )
  return { client, returned }
}

describe.each([
  ['StreamCodec', () => new StreamCodec()],
  ['SseCodec', () => new SseCodec({ keepAliveMs: 0 })],
])('%s: the caller stops reading early', (_name, createCodec) => {
  it('closes the handler stream once on break', async () => {
    const { client, returned } = setup(createCodec())
    for await (const tick of await client.ticks()) {
      expect(tick).toBe(0)
      break
    }
    expect(returned).toHaveBeenCalledTimes(1)
  })

  it('closes the handler stream once and keeps the error when the loop throws', async () => {
    const { client, returned } = setup(createCodec())
    const read = async () => {
      for await (const _tick of await client.ticks()) {
        throw new Error('from the loop')
      }
    }
    await expect(read()).rejects.toThrow('from the loop')
    expect(returned).toHaveBeenCalledTimes(1)
  })

  // One copy's `cancel()` waits until the other is cancelled or the stream ends.
  it('does not hang on break when an interceptor cloned the response', async () => {
    let copy: Response | undefined
    const { client, returned } = setup(createCodec(), [
      async ({ request, next }) => {
        const response = await next(request)
        copy = response.clone()
        return response
      },
    ])
    for await (const _tick of await client.ticks()) {
      break
    }
    expect(returned).not.toHaveBeenCalled()
    await copy?.body?.cancel()
    expect(returned).toHaveBeenCalledTimes(1)
  })
})

it('does not cancel the request body when the server stops reading input', async () => {
  const cancelled = vi.fn()
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(new TextEncoder().encode('{"input":1}\n'))
    },
    cancel: cancelled,
  })
  const { input } = await new StreamCodec().decodeRequest({
    contentType: 'application/jsonl',
    text: async () => '',
    formData: async () => new FormData(),
    body: () => body,
  })
  for await (const item of input as AsyncIterable<unknown>) {
    expect(item).toBe(1)
    break
  }
  expect(cancelled).not.toHaveBeenCalled()
  expect(body.locked).toBe(false)
})
