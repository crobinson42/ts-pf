---
"@ts-pf/contract": minor
"@ts-pf/server": minor
"@ts-pf/server-http": minor
"@ts-pf/mcp": minor
"@ts-pf/mvc-kit": minor
---

Procedure meta reaches every place that enforces policy, so one root middleware can enforce what each procedure declares in `.meta()`.

- `@ts-pf/server`: middleware opts (`.use()`, before the input check, and `.useAfter()`) and the server `CallInterceptor` ctx carry `meta`, the procedure's contract meta. `getProcedureMeta(procedure)` and the `ProcedureMeta` type are new exports.
- `@ts-pf/server-http`: `HandlerPlugin.onProcedure({ request, path, meta })` runs after lookup and before the body is read or the context factory runs. It can return a `Response` or throw a `PFError`.
- `@ts-pf/mcp`: `McpCallInfo.tool` is `McpToolInfo` (`{ name, path, meta }`, new export) and is also set on the info a `.visible()` predicate gets, so one `all({ visible })` predicate can filter tools by meta.
- `@ts-pf/contract`: the meta `.meta()` stores has its top level frozen (the object you pass is never frozen).

Upgrading: a test that compares `McpCallInfo.tool` with an exact `toEqual({ name, path })` now also needs `meta`, and code that wrote to a procedure's stored meta now throws.

`examples/policy` shows scopes enforced from meta in one root middleware that fails closed.
