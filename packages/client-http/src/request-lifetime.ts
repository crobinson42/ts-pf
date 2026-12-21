// Workaround for a Node (undici) gap. Remove when undici keeps the
// signal-following controller alive for as long as the signal is.
// DECISIONS.md: "Requests live as long as the response body".
/**
 * Requests kept alive for as long as their key is. In Node (undici) only a
 * `Request` holds the controller behind its `signal`; the signal it follows
 * reaches that controller through a weak reference. `fetch(request)` does not
 * keep the request once the response arrives, so a GC would cut a response
 * still being read off from the caller's abort. (`@ts-pf/server-http` has the
 * same private helper for handler signals.)
 */
const requests = new WeakMap<object, Request>()

/**
 * Keep `request` alive while `holder` is. The holders form a chain: a response
 * body holds the request that was sent, and each request an interceptor passed
 * to `next()` holds the one it replaced. An interceptor that passes on the
 * request it was given adds no link (it would overwrite the one already there).
 */
export function keepRequestAlive(holder: object, request: Request): void {
  if (holder !== request) {
    requests.set(holder, request)
  }
}
