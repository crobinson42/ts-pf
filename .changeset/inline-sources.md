---
"@ts-pf/astro": patch
---

JavaScript source maps embed their sources. The published maps pointed at `../src/*.ts`, which the package does not ship, so Vite warned about missing sources when a consumer built an app that imports ts-pf. This applies to every `@ts-pf/*` package, which share one build config.
