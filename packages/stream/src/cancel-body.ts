/**
 * Cancel a response body its reader is done with (a no-op once it has ended),
 * so a caller that stops early ends the server's stream. Not awaited: for a
 * cloned response, `cancel()` settles only when both copies are cancelled.
 */
export function cancelBody(body: ReadableStream<Uint8Array>): void {
  body.cancel().catch(() => {})
}
