---
'@ts-pf/client-http': patch
---

Docs: the README and skill now cover `FetchLink`'s `headers` option (an object, or a function that runs on each call). They also say that a custom `fetch` is called with only a `Request`, that setting `headers` in its `fetch(request, { headers })` drops `content-type` and `x-ts-pf-protocol`, and that setting `signal` there cuts off the caller's abort. No code change.
