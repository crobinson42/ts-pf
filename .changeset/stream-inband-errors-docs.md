---
'@ts-pf/stream': patch
'@ts-pf/server-http': patch
'@ts-pf/contract': patch
---

Document that a throw inside an `async function*` stream handler is an in-band failure on a 200 (a `PFError` keeps its code, other throws become `INTERNAL`, `status` is undefined), and that a refusal needing a real HTTP status belongs in an async handler that returns the stream. State plainly that the handler `signal` is `request.signal` and that a host which only cancels the response body calls `return()` without aborting it.
