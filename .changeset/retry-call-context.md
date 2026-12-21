---

## '@ts-pf/client': minor

`RetryPlugin`'s `retry` predicate now receives the call as a third argument, `{ path, input }`, like `DedupePlugin`'s `key`. Retrying reads only is `retry: (error, _attempt, { path }) => isRead(path) && isLocalFailure(error)`. Existing two-argument predicates are unaffected.
