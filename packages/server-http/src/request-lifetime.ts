/**
 * Requests kept alive for as long as their key is. In Node (undici) only a
 * `Request` holds the controller behind its `signal`; the signal it follows
 * reaches that controller through a weak reference. Once a handler has
 * returned a stream nothing else needs the request, so a GC would cut the
 * handler's `signal` off from a client disconnect.
 *
 * A `WeakMap` needs no cleanup and the body is not wrapped to see it end: the
 * request can be collected as soon as the body can.
 */
const requests = new WeakMap<object, Request>()

/**
 * Keep `request` alive while `holder` is. The holders form a chain: a streamed
 * response body holds the final request, and each request a plugin returned
 * holds the one it replaced. A plugin that returns the request it was given
 * adds no link (it would overwrite the one already there).
 */
export function keepRequestAlive(holder: object, request: Request): void {
  if (holder !== request) {
    requests.set(holder, request)
  }
}
