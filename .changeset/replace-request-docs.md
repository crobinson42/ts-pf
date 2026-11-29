---
"@ts-pf/client-http": patch
"@ts-pf/server-http": patch
---

Docs: more on replacing a request. In a `FetchInterceptor`, `headers` in a `new Request(request, { headers })` replaces every header, and `new Request(request)` uses up the original body. The `@ts-pf/server-http` README now has the skill's advice for a `HandlerPlugin` that returns a new request. No code change.
