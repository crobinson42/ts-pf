---
name: ts-pf-file
description: "Use when sending File or Blob attachments over ts-pf HTTP with MultipartCodec. Triggers: @ts-pf/file, MultipartCodec, multipart/form-data."
---

# @ts-pf/file

Opt-in `MultipartCodec` for binary attachments. JSON calls stay JSON.

Install: `npm i @ts-pf/file`

Link for agents: `npx skills experimental_sync -y`

## Do

```ts
import { MultipartCodec } from '@ts-pf/file'
import { FetchHandler } from '@ts-pf/server-http'
import { FetchLink } from '@ts-pf/client-http'

const codec = new MultipartCodec() // optional { maxFiles, maxFileSize, inner }
new FetchHandler(app, { codec })
new FetchLink({ url: '/rpc', codec })
```

Values that contain `File`/`Blob` are sent as `multipart/form-data` with the JSON envelope in part `rpc`. Put the same codec on handler and link.

The server reads the whole body (`formData()`) during decode, before the context function runs; `maxFiles` / `maxFileSize` (default 32 × 10 MiB) are checked after that read. Bound the total with `RequestLimitPlugin({ maxBodySize })` — it covers JSON calls on the same handler too, so size it for uploads or give uploads their own `FetchHandler` / prefix. Check credentials from headers in a `HandlerPlugin.onRequest` (runs before decode): throw `new PFError({ code: 'UNAUTHORIZED', status: 401 })` (no `status` → 400), list it after `CORSPlugin`, and scope it to multipart requests or upload paths. Large files: presigned upload to storage, or a plain route that streams the body.

## API

- `MultipartCodec`

## Pair with

- `ts-pf-server-http` / `ts-pf-client-http` (`{ codec }`)
- Wire: `@ts-pf/protocol` `PROTOCOL.md` (Binary attachments)

## Don't

- `PFFile`, `file()`, or exported walk helpers.
- Per-file caps as a `HandlerPlugin` — they are codec options. The total body cap is `RequestLimitPlugin`.
- Serve `stream()` procedures through it (`streams: false`; `FetchHandler` answers `400 BAD_REQUEST`) — that is `ts-pf-stream` (`StreamCodec` / `SseCodec`).
