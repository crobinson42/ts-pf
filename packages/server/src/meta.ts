import type { ImplementedProcedure } from './runtime.js'

/**
 * A procedure's contract meta (everything its `.meta()` calls set). One
 * object per procedure, and the same one reaches middleware, call
 * interceptors, `HandlerPlugin.onProcedure`, and `@ts-pf/mcp` (`catalog()`
 * lists a copy). `procedure.meta()` freezes its top level, so a policy key
 * cannot be replaced at run time; nested values are the app's (freeze shared
 * policy constants yourself). Read a key with your own type:
 * `meta.api as ApiPolicy | undefined`.
 */
export type ProcedureMeta = Readonly<Record<string, unknown>>

/** The contract meta of an implemented procedure (from `lookupProcedure`, or a leaf of `impl.router()`). */
export function getProcedureMeta(
  procedure: ImplementedProcedure,
): ProcedureMeta {
  return procedure['~pf'].contract['~pf'].meta as ProcedureMeta
}
