---
'@ts-pf/client-http': minor
'@ts-pf/astro': minor
---

`FetchLink` takes an optional `baseUrl` (`string | URL`) so a relative `url` such as `'/rpc'` works under Node, SSR, and tests, where `new Request('/rpc/x')` throws `Failed to parse URL`. It is resolved once in the constructor; an absolute `url` ignores it, and a malformed `baseUrl` throws `TypeError` at construction. Without `baseUrl` a relative `url` behaves as before. `createAstroClient` accepts and forwards `baseUrl`.
