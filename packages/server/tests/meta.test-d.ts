import type {
  CallInterceptor,
  MiddlewareFn,
  ProcedureMeta,
} from '@ts-pf/server'
import { describe, expectTypeOf, it } from 'vitest'

describe('procedure meta types', () => {
  it('gives middleware and interceptors read-only meta', () => {
    type MwMeta = Parameters<MiddlewareFn>[0]['meta']
    type IcMeta = Parameters<CallInterceptor>[0]['meta']
    expectTypeOf<MwMeta>().toEqualTypeOf<ProcedureMeta>()
    expectTypeOf<IcMeta>().toEqualTypeOf<ProcedureMeta>()
    expectTypeOf<ProcedureMeta>().toEqualTypeOf<
      Readonly<Record<string, unknown>>
    >()
    const mw: MiddlewareFn = async ({ meta, next }) => {
      // @ts-expect-error meta is read-only
      meta.api = {}
      return next()
    }
    void mw
  })
})
