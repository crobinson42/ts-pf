---
"@ts-pf/contract": minor
---

Export the `ExpandResult` and `ExpandedOutput` types. A function generic in an expansion list returns `ExpandResult<O, X, P>`, so a package that emits declarations for one without a return annotation failed with TS2883 until now.
