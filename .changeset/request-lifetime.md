---
"@ts-pf/server-http": patch
"@ts-pf/client-http": patch
"@ts-pf/stream": patch
---

Fix aborts lost after a garbage collection in Node, which drops the link between a `Request` and the signal it follows once that `Request` is collected.

- `FetchHandler`: a client disconnect that aborts the request now still aborts a streaming handler's `signal`. Before, it could be lost after a GC if a plugin replaced the request (such as `RequestLimitPlugin`, or your own plugin returning a `new Request(...)`), or if the host did not keep the request it passed to `handle()`.
- `FetchLink`: aborting a call's `signal` now still ends a stream or a multipart download, including when a `FetchInterceptor` passes `next()` a `new Request(request)`. An abort while a JSON body is being read can still be lost.

Not covered: a bare `request.clone()`, or a request made inside a custom `fetch`. The `@ts-pf/client-http` README and skill and the `@ts-pf/server-http` skill say how to replace a request safely.

The `@ts-pf/stream` docs now say that cancelling only the response body calls the stream's `return()` without aborting `signal`. No API change.
