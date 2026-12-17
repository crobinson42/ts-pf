import type { JsonSchema } from '@ts-pf/docs'
import type { ProcedureMeta } from '@ts-pf/server'
import type { McpEffect } from './meta.js'

/** What a caller brings to `McpTools.list` / `McpTools.call`. */
export type McpCallInfo = {
  /** Validated token info (HTTP: from `verifyBearer` or the SDK OAuth helpers). */
  authInfo?: {
    token: string
    clientId: string
    scopes: string[]
    expiresAt?: number
    resource?: URL
    resourceMetadataUrl?: string
    extra?: Record<string, unknown>
  }
  /** The HTTP request, when there is one. Headers are never forwarded to procedures. */
  requestInfo?: Request
  signal?: AbortSignal
  inputResponses?: Record<string, unknown>
  /** `modern` = MCP 2026-07-28, `legacy` = the 2025 protocol. */
  era?: 'legacy' | 'modern'
  /**
   * The tool this info is about: set by `McpTools.call` before `context` runs
   * (for a host call, the inner tool), and on the info a tool's `.visible()`
   * predicate gets, so one `all({ visible })` predicate can filter by each
   * tool's procedure meta. Unset for a host's own `visible`. Copy it into
   * your own context type to trace it in interceptors.
   */
  tool?: McpToolInfo
}

/** The tool an `McpCallInfo` is about. Frozen; computed once per bound tool. */
export type McpToolInfo = {
  readonly name: string
  /** Procedure path (`user.find`); `''` for a `$tool` composite. */
  readonly path: string
  /** The procedure's contract meta, the object middleware sees; `{}` for a composite. */
  readonly meta: ProcedureMeta
}

export type McpToolAnnotations = {
  readOnlyHint?: boolean
  destructiveHint?: boolean
}

export type McpToolDefinition = {
  name: string
  description: string
  inputSchema: JsonSchema
  /** Only when the tool declares `.output(schema, map)`; results are then checked. */
  outputSchema?: JsonSchema
  annotations: McpToolAnnotations
  effect: McpEffect
}

export type McpToolResult = {
  content: Array<{ type: 'text'; text: string }>
  structuredContent?: Record<string, unknown>
  isError?: true
}

/** A bound toolset: list and call tools without a transport (tests, agent frameworks, `./sdk`). */
export interface McpTools {
  /** The tools this caller may see (`.visible()` filters per caller). */
  list(info?: McpCallInfo): Promise<McpToolDefinition[]>
  /** A tool hidden from this caller answers like an unknown tool. */
  call(name: string, args: unknown, info?: McpCallInfo): Promise<McpToolResult>
  /**
   * OAuth scopes a call to `name` with `args` needs (`.scopes()`; for a host's
   * `call_*`, the named inner tool's). Empty for a tool or inner tool hidden
   * from this caller. With `./sdk` and a verified token, a missing one is a
   * `403 insufficient_scope` step-up over HTTP. Optional for hand-written tools.
   */
  scopesFor?(
    name: string,
    args: unknown,
    info?: McpCallInfo,
  ): Promise<readonly string[]>
}
