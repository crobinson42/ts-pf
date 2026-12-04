---
"@ts-pf/contract": minor
---

Export the `ExpandResult` and `ExpandedOutput` types. The inferred return of a function generic in an expansion list contains `ExpandResult<O, X, P>`, so a package that emits declarations for one without a return annotation failed with TS2883 until now.
