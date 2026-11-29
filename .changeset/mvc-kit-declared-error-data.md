---
"@ts-pf/mvc-kit": patch
---

Docs: show how to keep a declared error's typed `data` in a ViewModel. Call through `asResult` (`@ts-pf/client`), store the data in state, and rethrow so the task still fails. The README and skill also say where that `data` is validated: on the server, when the procedure's handler or middleware throws a declared code. It is not validated on the client, or when a `PFError` is thrown outside the procedure (a server call interceptor, `HandlerPlugin.onRequest` / `onContext`, the context function).
