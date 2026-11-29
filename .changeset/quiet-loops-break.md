---
'@ts-pf/stream': patch
---

Leaving a `for await` over a `StreamCodec` output stream early (`break`, or a throw in the loop) now cancels the response body, so the server is told to stop. Before, only `SseCodec` did. With `SseCodec`, leaving the loop early no longer hangs when a `FetchInterceptor` has cloned the response.
