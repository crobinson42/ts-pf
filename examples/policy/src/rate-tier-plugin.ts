import { PFError } from '@ts-pf/protocol'
import type { HandlerPlugin } from '@ts-pf/server-http'
import { policyOf } from './policy.js'

/**
 * Cheap HTTP-only gate that runs after lookup and before the body is read or
 * the context factory runs: a refused request costs no body parse and no
 * token lookup. Counts calls per credential and procedure in a fixed window.
 * Authorization stays in `enforcePolicy`, which every transport runs.
 *
 * It throws a `PFError` rather than returning a bare `Response`, so the
 * refusal is an RPC error envelope a ts-pf client can switch on
 * (`RATE_LIMITED`); a raw 429 would reach it as `INTERNAL` "Non-RPC response".
 */
export class RateTierPlugin implements HandlerPlugin {
  readonly name = 'rate-tier'
  private readonly counts = new Map<string, number>()

  constructor(private readonly limits: Record<'standard' | 'strict', number>) {}

  onProcedure({
    request,
    path,
    meta,
  }: Parameters<NonNullable<HandlerPlugin['onProcedure']>>[0]) {
    const policy = policyOf(meta)
    if (!policy) {
      return undefined // enforcePolicy refuses it
    }
    const caller = request.headers.get('authorization') ?? 'anonymous'
    const key = `${caller} ${path.join('/')}`
    const count = (this.counts.get(key) ?? 0) + 1
    this.counts.set(key, count)
    if (count <= this.limits[policy.rateTier]) {
      return undefined
    }
    throw new PFError({
      code: 'RATE_LIMITED',
      message: 'Too many requests',
      status: 429,
    })
  }

  /** Starts a new window. A real limiter would expire keys on a timer or in a shared store. */
  reset(): void {
    this.counts.clear()
  }
}
