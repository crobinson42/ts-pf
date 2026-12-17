import { asResult } from '@ts-pf/client'
import {
  createLocalClient,
  getProcedureMeta,
  lookupProcedure,
} from '@ts-pf/server'
import { beforeEach, describe, expect, it } from 'vitest'
import { app } from '../src/app.js'
import { createApiClient } from '../src/client.js'
import worker, { rateTier } from '../src/server.js'

const fetchImpl: typeof fetch = async (input, init) =>
  worker.fetch(input instanceof Request ? input : new Request(input, init))

const as = (token?: string) =>
  createApiClient({ fetch: fetchImpl, ...(token ? { token } : {}) })

describe('policy from contract meta', () => {
  beforeEach(() => rateTier.reset())

  it('lets a caller with the declared scope through', async () => {
    await expect(
      as('reader-token').locations.list({ limit: 5 }),
    ).resolves.toEqual([{ id: 1, name: 'HQ' }])
    await expect(as().health()).resolves.toEqual({ ok: true })
  })

  it('refuses a missing scope with 403 FORBIDDEN', async () => {
    const result = await asResult(
      as('reader-token').locations.create({ name: 'Annex' }),
    )
    expect(result.error).toMatchObject({
      code: 'FORBIDDEN',
      message: 'Missing scope: locations:write',
      status: 403,
    })
  })

  it('fails closed for a procedure that declares no policy', async () => {
    const result = await asResult(as('admin-token').debug())
    expect(result.error).toMatchObject({
      code: 'FORBIDDEN',
      message: 'No access policy',
    })
  })

  it('refuses before the input check, so an unauthorized caller learns nothing about input', async () => {
    const result = await asResult(as().locations.list({ limit: 1_000 }))
    expect(result.error).toMatchObject({ code: 'FORBIDDEN' })
  })

  it('rate-limits the strict tier before the body is read', async () => {
    const admin = as('admin-token')
    await admin.locations.create({ name: 'A' })
    await admin.locations.create({ name: 'B' })
    const refused = await asResult(admin.locations.create({ name: 'C' }))
    expect(refused.error).toMatchObject({
      code: 'RATE_LIMITED',
      status: 429,
    })
    const request = new Request('http://localhost/rpc/locations/create', {
      method: 'POST',
      headers: {
        authorization: 'Bearer admin-token',
        'content-type': 'application/json',
      },
      body: JSON.stringify({ input: { name: 'C' } }),
    })
    const response = await worker.fetch(request)
    expect(response.status).toBe(429)
    expect(request.bodyUsed).toBe(false)
  })

  it('enforces the same policy on every transport (in-process here)', async () => {
    const local = createLocalClient(app, { context: {} })
    await expect(local.locations.list({ limit: 1 })).rejects.toMatchObject({
      code: 'FORBIDDEN',
    })
  })

  it('reads the policy back for review with getProcedureMeta', () => {
    const create = lookupProcedure(app, ['locations', 'create'])
    expect(create && getProcedureMeta(create)).toEqual({
      api: { scopes: ['locations:write'], rateTier: 'strict' },
    })
  })
})
