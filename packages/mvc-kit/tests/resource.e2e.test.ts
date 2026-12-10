import { asResult } from '@ts-pf/client'
import type { ContractClient } from '@ts-pf/contract'
import { procedure, router } from '@ts-pf/contract'
import { PFError } from '@ts-pf/protocol'
import { createImplementer, createLocalClient } from '@ts-pf/server'
import { isAbortError, Resource, ViewModel } from 'mvc-kit'
import { describe, expect, expectTypeOf, it, vi } from 'vitest'
import { z } from 'zod'
import { bindClient } from '../src/bind-client.js'
import { issuesToFieldErrors } from '../src/issues-to-field-errors.js'
import { taskIssues } from '../src/task-issues.js'

const planet = z.object({ id: z.number(), name: z.string() })

const contract = router({
  planet: {
    list: procedure.output(z.array(planet)),
    find: procedure
      .input(z.object({ id: z.number() }))
      .output(planet)
      .errors({
        NOT_FOUND: { status: 404, data: z.object({ id: z.number() }) },
      }),
    brew: procedure.errors({ TEAPOT: { message: 'short and stout' } }),
    create: procedure
      .input(z.object({ name: z.string().min(1, 'Required') }))
      .output(planet),
  },
})

const impl = createImplementer(contract)
const app = impl.router({
  planet: {
    list: impl.planet.list.handler(async () => [
      { id: 1, name: 'Earth' },
      { id: 2, name: 'Mars' },
    ]),
    find: impl.planet.find.handler(async ({ input, errors }) => {
      if (input.id === 1) {
        return { id: 1, name: 'Earth' }
      }
      throw errors.NOT_FOUND({ id: input.id })
    }),
    brew: impl.planet.brew.handler(async ({ errors }) => {
      throw errors.TEAPOT()
    }),
    create: impl.planet.create.handler(async ({ input }) => ({
      id: 3,
      name: input.name,
    })),
  },
})

type Planet = { id: number; name: string }

class PlanetsResource extends Resource<Planet> {
  private rpc: ContractClient<typeof contract>

  constructor(client: ContractClient<typeof contract>) {
    super()
    this.rpc = bindClient(client, this)
  }

  async loadAll() {
    this.reset(await this.rpc.planet.list())
  }

  async loadById(id: number) {
    this.upsert(await this.rpc.planet.find({ id }))
  }

  async brew() {
    await this.rpc.planet.brew()
  }

  async create(name: string) {
    this.add(await this.rpc.planet.create({ name }))
  }
}

class FindPlanetViewModel extends ViewModel<{ missingId: number | null }> {
  private rpc: ContractClient<typeof contract>

  constructor(client: ContractClient<typeof contract>) {
    super({ missingId: null })
    this.rpc = bindClient(client, this)
  }

  async submit(id: number) {
    this.set({ missingId: null })
    const result = await asResult(this.rpc.planet.find({ id }))
    if (!result.ok) {
      if (result.error.code === 'NOT_FOUND') {
        expectTypeOf(result.error.data).toEqualTypeOf<{ id: number }>()
        this.set({ missingId: result.error.data.id })
      }
      throw result.error
    }
    return result.data
  }
}

describe('bindClient + ViewModel', () => {
  it('keeps declared error data from asResult and still fails the task', async () => {
    const vm = new FindPlanetViewModel(createLocalClient(app, { context: {} }))
    vm.init()
    await expect(vm.submit(999)).rejects.toBeInstanceOf(PFError)
    expect(vm.state.missingId).toBe(999)
    expect(vm.async.submit.errorCode).toBe('NOT_FOUND')

    await expect(vm.submit(1)).resolves.toEqual({ id: 1, name: 'Earth' })
    expect(vm.state.missingId).toBeNull()
    expect(vm.async.submit.errorCode).toBeNull()

    await expect(vm.submit('x' as never)).rejects.toBeInstanceOf(PFError)
    expect(vm.state.missingId).toBeNull()
    expect(vm.async.submit.errorCode).toBe('VALIDATION')
  })
})

describe('bindClient + Resource', () => {
  it('loads a list through a Resource', async () => {
    const client = createLocalClient(app, { context: {} })
    const resource = new PlanetsResource(client)
    resource.init()
    await resource.loadAll()
    expect(resource.items).toEqual([
      { id: 1, name: 'Earth' },
      { id: 2, name: 'Mars' },
    ])
  })

  it('surfaces NOT_FOUND on async.errorCode with PFError cause', async () => {
    const client = createLocalClient(app, { context: {} })
    const resource = new PlanetsResource(client)
    resource.init()
    await expect(resource.loadById(999)).rejects.toBeInstanceOf(PFError)
    expect(resource.async.loadById.errorCode).toBe('NOT_FOUND')
    expect(resource.async.loadById.errorCode).not.toBe('not_found')
    const cause = resource.async.loadById.cause
    expect(cause).toBeInstanceOf(PFError)
    expect((cause as PFError).data).toEqual({ id: 999 })
  })

  it('classifies a declared error without status by its code, not unknown', async () => {
    const client = createLocalClient(app, { context: {} })
    const resource = new PlanetsResource(client)
    resource.init()
    await expect(resource.brew()).rejects.toBeInstanceOf(PFError)
    expect(resource.async.brew.errorCode).toBe('TEAPOT')
    const cause = resource.async.brew.cause as PFError
    expect(cause).toBeInstanceOf(PFError)
    expect(cause.code).toBe('TEAPOT')
    expect(cause.status).toBe(400)
  })

  it('reads VALIDATION issues from the failed task with taskIssues', async () => {
    const client = createLocalClient(app, { context: {} })
    const resource = new PlanetsResource(client)
    resource.init()
    await expect(resource.create('')).rejects.toBeInstanceOf(PFError)
    expect(resource.async.create.errorCode).toBe('VALIDATION')
    expect(issuesToFieldErrors(taskIssues(resource.async.create))).toEqual({
      name: 'Required',
    })
    expect(taskIssues(resource.async.brew)).toEqual([])
  })

  it('rejects a cut-off FetchLink-shaped abort without setting async.error', async () => {
    const hang = vi.fn((_opts?: { signal?: AbortSignal }) => {
      const signal = _opts?.signal
      return new Promise<Planet[]>((_, reject) => {
        const fail = () => {
          const abort = new Error('aborted')
          abort.name = 'AbortError'
          reject(
            new PFError({
              code: 'INTERNAL',
              status: 0,
              local: true,
              message: 'Request aborted',
              cause: abort,
            }),
          )
        }
        if (signal?.aborted) {
          fail()
          return
        }
        signal?.addEventListener('abort', fail)
      })
    })
    const client = { planet: { list: hang } }

    class HangResource extends Resource<Planet> {
      private rpc: typeof client

      constructor() {
        super()
        this.rpc = bindClient(client as never, this) as typeof client
      }

      async loadAll() {
        this.reset(await this.rpc.planet.list())
      }
    }

    const resource = new HangResource()
    resource.init()
    const pending = resource.loadAll()
    resource.dispose()
    // mvc-kit >= 4.11 rethrows a cut-off call's abort (walking .cause one
    // level) to the caller, instead of resolving undefined — while still
    // swallowing it from mvc-kit's own async tracking below.
    await expect(pending).rejects.toSatisfy(isAbortError)
    expect(resource.async.loadAll.error).toBe(null)
    expect(resource.async.loadAll.errorCode).toBe(null)
  })
})
