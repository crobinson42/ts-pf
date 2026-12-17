import { getDocs } from '@ts-pf/docs'
import type { ProcedureMeta } from '@ts-pf/server'
import { MCP_KEY, type McpEffect, type McpMeta } from './meta.js'
import type { ToolSpec } from './tool.js'
import type { McpToolAnnotations } from './types.js'

/** The meta of a tool with no procedure (a composite, a host's own tools). */
export const NO_META: ProcedureMeta = Object.freeze({})

/** The procedure's contract meta (frozen by `procedure.meta()`); `{}` for a composite. */
export function contractMeta(spec: ToolSpec): ProcedureMeta {
  return (spec.procedure?.['~pf'].meta ?? NO_META) as ProcedureMeta
}

function mcpMeta(spec: ToolSpec): McpMeta | undefined {
  const value = contractMeta(spec)[MCP_KEY]
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return undefined
  }
  return value as McpMeta
}

/** `.effect()` → `mcp({ effect })`; `undefined` when neither classifies the tool. */
export function declaredEffect(spec: ToolSpec): McpEffect | undefined {
  return spec.effect ?? mcpMeta(spec)?.effect
}

/** Unclassified tools count as `write`: they never claim to be harmless. */
export function effectOf(spec: ToolSpec): McpEffect {
  return declaredEffect(spec) ?? 'write'
}

/** `.describe()` → `mcp({ description })` → `docs().description` → `docs().summary`. */
export function descriptionOf(spec: ToolSpec): string {
  const docs = getDocs(contractMeta(spec))
  return (
    spec.description ??
    mcpMeta(spec)?.description ??
    docs?.description ??
    docs?.summary ??
    ''
  )
}

export function tagsOf(spec: ToolSpec): readonly string[] {
  return getDocs(contractMeta(spec))?.tags ?? []
}

export function aliasesOf(spec: ToolSpec): readonly string[] {
  return mcpMeta(spec)?.aliases ?? []
}

export function isHidden(spec: ToolSpec): boolean {
  return getDocs(contractMeta(spec))?.hidden === true
}

export function annotationsFor(effect: McpEffect): McpToolAnnotations {
  if (effect === 'read') return { readOnlyHint: true }
  return { readOnlyHint: false, destructiveHint: effect === 'destructive' }
}
