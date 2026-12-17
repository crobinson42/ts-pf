import { PFError } from '@ts-pf/protocol'
import type { MiddlewareFn, ProcedureMeta } from '@ts-pf/server'

/**
 * The app's own meta key. ts-pf stores it and hands it to middleware,
 * interceptors, `HandlerPlugin.onProcedure`, and `catalog()`; it never reads it.
 */
export type ApiPolicy = {
  /** Scopes the caller must hold; `[]` means any caller, signed in or not. */
  readonly scopes: readonly string[]
  readonly rateTier: 'standard' | 'strict'
}

/** `.meta(api({ ... }))`: the shape is checked where the contract declares it. */
export function api(policy: ApiPolicy): { api: ApiPolicy } {
  return {
    api: Object.freeze({
      ...policy,
      scopes: Object.freeze([...policy.scopes]),
    }),
  }
}

export function policyOf(meta: ProcedureMeta): ApiPolicy | undefined {
  return meta.api as ApiPolicy | undefined
}

export type Identity = { readonly scopes: readonly string[] }

const forbidden = (message: string) =>
  new PFError({ code: 'FORBIDDEN', message, status: 403 })

/**
 * Mounted once, at the root: every procedure's own policy is enforced here.
 * Fails closed: a procedure that declares no `api` policy cannot be called,
 * so forgetting `.meta(api(...))` refuses calls instead of opening them.
 */
export const enforcePolicy: MiddlewareFn<{ identity?: Identity }> = async ({
  context,
  meta,
  next,
}) => {
  const policy = policyOf(meta)
  if (!policy) {
    throw forbidden('No access policy')
  }
  const held = context.identity?.scopes ?? []
  const missing = policy.scopes.filter((scope) => !held.includes(scope))
  if (missing.length > 0) {
    throw forbidden(`Missing scope: ${missing.join(', ')}`)
  }
  return next()
}
