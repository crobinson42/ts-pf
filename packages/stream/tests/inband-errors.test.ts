import { createClient } from '@ts-pf/client'
import { FetchLink } from '@ts-pf/client-http'
import { procedure, router } from '@ts-pf/contract'
import { PFError } from '@ts-pf/protocol'
import { createImplementer } from '@ts-pf/server'
import { FetchHandler } from '@ts-pf/server-http'
import { SseCodec, StreamCodec, stream } from '@ts-pf/stream'
import { describe, expect, it } from 'vitest'
import { z } from 'zod'

const contract = router({
  // The refusal is thrown inside an `async function*`: after the response is committed.
  inGenerator: procedure.output(stream(z.object({ n: z.number() }))),
  // The same refusal thrown in a plain async handler that returns the generator.
  beforeStream: procedure.output(stream(z.object({ n: z.number() }))),
  // A non-PFError throw before the first yield.
  crash: procedure.output(stream(z.object({ n: z.number() }))),
})

const refuse = (): never => {
  throw new PFError({ code: 'FORBIDDEN', message: 'no access', status: 403 })
}

async function* items() {
  yield { n: 1 }
}

const impl = createImplementer(contract)
const app = impl.router({
  inGenerator: impl.inGenerator.handler(async function* () {
    yield { n: refuse() }
  }),
  beforeStream: impl.beforeStream.handler(async () => {
    refuse()
    return items()
  }),
  crash: impl.crash.handler(async function* () {
    yield {
      n: (() => {
        throw new Error('db password is hunter2')
      })(),
    }
  }),
})

describe.each([
  ['StreamCodec', new StreamCodec(), 'application/jsonl'],
  ['SseCodec', new SseCodec(), 'text/event-stream'],
])('refusing a stream call (%s)', (_name, codec, contentType) => {
  const handler = new FetchHandler(app, { codec })

  async function serve(req: Request): Promise<Response> {
    const result = await handler.handle(req, { prefix: '/rpc', context: {} })
    if (!result.matched) {
      throw new Error('not matched')
    }
    return result.response
  }

  const post = (name: string) =>
    serve(
      new Request(`http://localhost/rpc/${name}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: '{}',
      }),
    )

  const fetchOver: typeof fetch = (input, init) =>
    serve(input instanceof Request ? input : new Request(input, init))

  const client = createClient<typeof contract>(
    new FetchLink({ url: 'http://localhost/rpc', fetch: fetchOver, codec }),
  )

  async function drain(
    call: Promise<AsyncIterable<unknown>>,
  ): Promise<unknown> {
    try {
      for await (const _item of await call) {
        // drain
      }
    } catch (error) {
      return error
    }
    return undefined
  }

  it('a throw in an async generator answers 200 and fails in-band', async () => {
    const res = await post('inGenerator')
    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toContain(contentType)

    const err = await drain(client.inGenerator())
    expect(err).toBeInstanceOf(PFError)
    expect(err).toMatchObject({
      code: 'FORBIDDEN',
      message: 'no access',
      status: undefined,
    })
  })

  it('turns a non-PFError throw in an async generator into INTERNAL', async () => {
    const res = await post('crash')
    expect(res.status).toBe(200)

    const err = await drain(client.crash())
    expect(err).toBeInstanceOf(PFError)
    expect(err).toMatchObject({ code: 'INTERNAL', status: undefined })
    expect((err as PFError).message).not.toContain('hunter2')
  })

  it('the same throw before the stream starts answers the real status with no stream', async () => {
    const res = await post('beforeStream')
    expect(res.status).toBe(403)
    expect(res.headers.get('content-type')).toContain('application/json')
    expect(res.headers.get('content-type')).not.toContain(contentType)

    // the call rejects before any iterator is returned
    const err = await client.beforeStream().then(
      () => undefined,
      (error: unknown) => error,
    )
    expect(err).toBeInstanceOf(PFError)
    expect(err).toMatchObject({ code: 'FORBIDDEN', status: 403 })
  })
})
