---
"@ts-pf/file": patch
"@ts-pf/server-http": patch
---

Docs: `MultipartCodec` reads the whole body during decode, before the context function runs, and checks `maxFiles` / `maxFileSize` after that read. The `@ts-pf/file` README and skill now say how to limit that: cap the total with `RequestLimitPlugin` (sized for uploads, or a separate handler), check credentials in a `HandlerPlugin.onRequest` before decode (throw a `PFError` with `status: 401`, after `CORSPlugin`, scoped to uploads), or upload large files to storage directly. The `@ts-pf/server-http` skill separates per-file caps (codec options) from the total body cap (`RequestLimitPlugin`) and notes that the context function runs after decode.
