// Types that appear in inferred toolkit / toolset types, so a consumer can
// `export const usersMcp = tk.$toolset(...)` under `declaration: true`.
export type { AllTools } from './all.js'
export { all } from './all.js'
export { type AuditFinding, type AuditOptions, audit } from './audit.js'
export { bindTools } from './bind.js'
export type { CompositeTool } from './composite.js'
export type { ToolkitNode } from './node.js'
export {
  bm25Search,
  type DenseSearchOptions,
  denseSearch,
  type Embed,
  type EmbedOptions,
  hybridSearch,
  type SearchContext,
  type SearchDocument,
  type SearchFactory,
  type SearchIndex,
} from './search.js'
export type {
  BuilderState,
  MapperOptions,
  ToolBuilder,
  ToolPhantom,
} from './tool.js'
export { createToolkit, type Toolkit } from './toolkit.js'
export type { Host, Toolset } from './toolset.js'
export type {
  McpCallInfo,
  McpToolDefinition,
  McpToolInfo,
  McpToolResult,
  McpTools,
} from './types.js'
