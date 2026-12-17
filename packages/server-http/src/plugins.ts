import type { ProcedureMeta } from '@ts-pf/server'

export interface HandlerPlugin {
  readonly name: string
  onRequest?(ctx: {
    request: Request
  }): Request | Response | undefined | Promise<Request | Response | undefined>
  /**
   * After the procedure is found and before the body is read or the context
   * factory runs: refuse a call from its contract meta (scopes, rate tier)
   * without paying for the decode. Throw a `PFError` to answer with its code
   * and status (the error path, as from `onRequest`). A returned `Response`
   * is sent as is, without an RPC envelope: a ts-pf client reads it as
   * `INTERNAL` "Non-RPC response".
   */
  onProcedure?(ctx: {
    request: Request
    path: readonly string[]
    meta: ProcedureMeta
  }): Response | undefined | Promise<Response | undefined>
  onContext?(ctx: {
    request: Request
    context: unknown
  }): unknown | Promise<unknown>
  onResponse?(ctx: {
    request: Request
    response: Response
    context?: unknown
  }): Response | undefined | Promise<Response | undefined>
  onError?(ctx: {
    request: Request
    error: unknown
    context?: unknown
  }): void | Promise<void>
}
