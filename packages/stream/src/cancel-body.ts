/**
 * Cancel a response body its reader is done with (a no-op once it has ended),
 * so the server is told when a caller stops early. Not awaited: for a cloned
 * response, `cancel()` does not settle until the other copy is cancelled or
 * the stream ends.
 */
export function cancelBody(body: ReadableStream<Uint8Array>): void {
  body.cancel().catch(() => {})
}
