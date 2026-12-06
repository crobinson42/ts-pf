// Consumer agent docs. Every published @ts-pf/* package ships
// agent/<pkg>.md (read from node_modules/@ts-pf/<pkg>/agent/<pkg>.md);
// "files" must include "agent". @ts-pf/contract also ships the entry file
// agent/ts-pf.md (catalog + happy path), its agent/ts-pf/*.md references, and
// the single stub skill skills/ts-pf/SKILL.md. No other SKILL.md ships.
// package.json keywords must include the shared family terms.
// The entry file must list every published package in its catalog, stay under
// a size ceiling, and every node_modules/@ts-pf/<pkg>/agent/... path (and
// relative .md link) in the agent docs must resolve to a real file.
// The stub description must be a quoted YAML scalar naming every opt-in package.
// skills/README.md must list every agent doc path.
// Every symbol an agent doc lists under "## API" must be named in that
// package's README (README = narrative + install + one snippet; agent doc =
// Do / API / Pair with / Don't; the two surfaces must not drift).
// Code, agent docs, READMEs, and examples must not use oRPC names
// (.agents/rules.md "Public names").
import { existsSync } from 'node:fs'
import { readdir, readFile } from 'node:fs/promises'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const packagesDir = join(root, 'packages')
const errors = []

// Core packages are the default install; everything else published under
// packages/ is an opt-in capability the entry-file catalog must name. message-server /
// message-client are named by their family token "message".
const CORE = new Set([
  'contract',
  'protocol',
  'server',
  'client',
  'http',
  'server-http',
  'client-http',
])

// rules.md "Public names" → "Not" column. Word-boundary matches fail in code
// and prose; `oc.` / `os.` only in code files (prose cannot be told apart
// from ordinary words such as "macOS." or "os.").
const BANNED_WORDS = [
  'RPCHandler',
  'RPCLink',
  'mergeRouters',
  'createRouterClient',
  'createRouterUtils',
  'createSWRUtils',
  'eventIterator',
]
const BANNED = new RegExp(`\\b(?:${BANNED_WORDS.join('|')})\\b|\\bsafe\\(`, 'g')
const BANNED_CODE_ONLY = /\b(?:oc|os)\./g
const HUB_REL = 'packages/contract/agent/ts-pf.md'
const STUB_REL = 'contract/skills/ts-pf/SKILL.md'
// The entry file is read on every ts-pf task; past this it costs more than the
// twenty skill descriptions it replaced did.
const HUB_MAX_BYTES = 9000
// Prose may forbid a name: "No `mergeRouters`", a `## Don't` /
// `## Anti-patterns` section, or the entry file's Use / Not table rows.
const NEGATED = /\b(?:no|not|never)\s+`?(?:[\w*]+`?\s*\/\s*`?)*$/i
const DONT_HEADING = /^#+\s*(?:don'?t|anti-patterns?)\b/i

// npx skills experimental_sync parses front matter as YAML. An unquoted
// description that contains `Triggers:` is a nested mapping and the skill
// is skipped. Descriptions that contain `:` must be a quoted scalar.
function unquoteYamlScalar(raw) {
  const value = raw.trim()
  if (value.length >= 2 && value.startsWith('"') && value.endsWith('"')) {
    try {
      const parsed = JSON.parse(value)
      return typeof parsed === 'string' ? parsed : null
    } catch {
      return null
    }
  }
  if (value.length >= 2 && value.startsWith("'") && value.endsWith("'")) {
    return value.slice(1, -1).replaceAll("''", "'")
  }
  return null
}

function parseFrontmatter(text) {
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---/)
  if (!match) return null
  const block = match[1]
  const name = block.match(/^name:\s*(.+)$/m)?.[1]?.trim()
  const rawDescription = block.match(/^description:\s*(.+)$/m)?.[1]?.trim()
  const quoted = rawDescription ? unquoteYamlScalar(rawDescription) : null
  const description = quoted ?? rawDescription
  const descriptionNeedsQuotes = Boolean(
    rawDescription && quoted === null && /:/.test(rawDescription),
  )
  return {
    name,
    description,
    hasDescription: Boolean(description),
    descriptionNeedsQuotes,
  }
}

async function checkStub() {
  let body
  try {
    body = await readFile(join(packagesDir, STUB_REL), 'utf8')
  } catch {
    errors.push(`missing ${STUB_REL}`)
    return
  }
  const frontmatter = parseFrontmatter(body)
  if (!frontmatter) {
    errors.push(`${STUB_REL}: missing YAML frontmatter`)
    return
  }
  if (frontmatter.name !== 'ts-pf') {
    errors.push(`${STUB_REL}: name "${frontmatter.name}" !== "ts-pf"`)
  }
  if (!frontmatter.hasDescription) {
    errors.push(`${STUB_REL}: missing description`)
  }
  if (frontmatter.descriptionNeedsQuotes) {
    errors.push(
      `${STUB_REL}: description contains ":" and must be a quoted YAML scalar (npx skills experimental_sync)`,
    )
  }
  if (!body.includes('node_modules/@ts-pf/contract/agent/ts-pf.md')) {
    errors.push(
      `${STUB_REL}: body must point at node_modules/@ts-pf/contract/agent/ts-pf.md`,
    )
  }
  return frontmatter
}

async function checkAgentDoc(pkgDir) {
  const rel = `${pkgDir}/agent/${pkgDir}.md`
  let body
  try {
    body = await readFile(join(packagesDir, rel), 'utf8')
  } catch {
    errors.push(`missing ${rel}`)
    return
  }
  if (/^---\r?\n/.test(body)) {
    errors.push(
      `${rel}: must not have YAML frontmatter (agent docs are not skills)`,
    )
  }
  if (!body.startsWith(`# @ts-pf/${pkgDir}\n`)) {
    errors.push(`${rel}: first line must be "# @ts-pf/${pkgDir}"`)
  }
}

const entries = await readdir(packagesDir, { withFileTypes: true })
const published = []
let checked = 0

for (const entry of entries) {
  if (!entry.isDirectory()) continue
  const pkgPath = join(packagesDir, entry.name, 'package.json')
  let pkg
  try {
    pkg = JSON.parse(await readFile(pkgPath, 'utf8'))
  } catch {
    continue
  }
  if (pkg.private || !pkg.name?.startsWith('@ts-pf/')) continue
  published.push(entry.name)
  checked += 1

  const files = pkg.files ?? []
  if (!files.includes('agent')) {
    errors.push(`${entry.name}: package.json files must include "agent"`)
  }
  if (entry.name === 'contract' && !files.includes('skills')) {
    errors.push(
      'contract: package.json files must include "skills" (the ts-pf stub)',
    )
  }
  if (entry.name !== 'contract' && files.includes('skills')) {
    errors.push(
      `${entry.name}: package.json files must not include "skills" (only contract ships the stub)`,
    )
  }

  const requiredKeywords = [
    'ts-pf',
    'typescript',
    'rpc',
    'typesafe',
    'typed-rpc',
    'api',
    'contract-first',
  ]
  const keywords = Array.isArray(pkg.keywords) ? pkg.keywords : []
  if (keywords.length === 0) {
    errors.push(
      `${entry.name}: package.json must include a non-empty keywords array`,
    )
  } else {
    for (const keyword of requiredKeywords) {
      if (!keywords.includes(keyword)) {
        errors.push(
          `${entry.name}: package.json keywords must include "${keyword}"`,
        )
      }
    }
  }

  await checkAgentDoc(entry.name)
}

const stub = await checkStub()

const requiredTokens = new Set()
for (const name of published) {
  if (CORE.has(name)) continue
  const family = name.replace(/-(?:server|client)$/, '')
  requiredTokens.add(published.includes(family) ? family : name)
}

if (stub) {
  const haystack = (stub.description ?? '').toLowerCase()
  for (const token of [...requiredTokens].sort()) {
    if (!haystack.includes(token)) {
      errors.push(
        `${STUB_REL}: description must mention "${token}" (opt-in package)`,
      )
    }
  }
}

// Entry file: one catalog row per published package and a size ceiling.
let hub
try {
  hub = await readFile(join(root, HUB_REL), 'utf8')
} catch {
  errors.push(`missing ${HUB_REL}`)
}
if (hub !== undefined) {
  if (Buffer.byteLength(hub) > HUB_MAX_BYTES) {
    errors.push(
      `${HUB_REL}: ${Buffer.byteLength(hub)} bytes exceeds the ${HUB_MAX_BYTES} byte ceiling (move detail into agent/ts-pf/*.md)`,
    )
  }
  const rows = hub.split('\n').filter((line) => /^\|/.test(line))
  for (const name of published) {
    const cell = new RegExp(`\`@ts-pf/${name}\`(?![\\w/-])`)
    if (!rows.some((row) => cell.test(row))) {
      errors.push(
        `${HUB_REL}: catalog table must have a row naming \`@ts-pf/${name}\``,
      )
    }
  }
}

const NODE_MODULES_PATH =
  /node_modules\/@ts-pf\/([\w-]+)\/agent\/([\w./-]+\.md)/g
const MD_LINK = /\]\(([^)#\s]+\.md)(?:#[^)]*)?\)/g
// Every node_modules path and relative .md link in any agent doc must resolve
// (a typo here sends a consumer's agent to a file that does not exist).
for (const name of published) {
  for (const path of await walk(join(packagesDir, name, 'agent'))) {
    if (!path.endsWith('.md')) continue
    const rel = relative(root, path)
    const text = await readFile(path, 'utf8')
    for (const [match, pkg, file] of text.matchAll(NODE_MODULES_PATH)) {
      if (!existsSync(join(packagesDir, pkg, 'agent', file))) {
        errors.push(`${rel}: ${match} does not exist in packages/${pkg}/agent/`)
      }
    }
    for (const [, target] of text.matchAll(MD_LINK)) {
      if (/^https?:/.test(target)) continue
      if (!existsSync(resolve(dirname(path), target))) {
        errors.push(`${rel}: link ${target} does not resolve`)
      }
    }
  }
}

// Only contract ships a SKILL.md, and only the ts-pf stub: the per-package
// skills were folded into agent/<pkg>.md.
for (const name of published) {
  for (const path of await walk(join(packagesDir, name))) {
    if (
      path.endsWith('/SKILL.md') &&
      relative(packagesDir, path) !== STUB_REL
    ) {
      errors.push(
        `packages/${relative(packagesDir, path)}: only ${STUB_REL} may ship (agent docs live in agent/<pkg>.md)`,
      )
    }
  }
}

async function walk(dir, out = []) {
  let entries
  try {
    entries = await readdir(dir, { withFileTypes: true })
  } catch {
    return out
  }
  for (const entry of entries) {
    if (entry.name === 'node_modules' || entry.name === 'dist') continue
    const path = join(dir, entry.name)
    if (entry.isDirectory()) await walk(path, out)
    else out.push(path)
  }
  return out
}

async function bannedNameTargets() {
  const files = [join(root, 'README.md')]
  for (const name of published) {
    await walk(join(packagesDir, name, 'src'), files)
    await walk(join(packagesDir, name, 'agent'), files)
    await walk(join(packagesDir, name, 'skills'), files)
  }
  for (const path of await walk(join(root, 'examples'))) {
    const rel = relative(root, path)
    if (rel.split('/').includes('src') || rel.endsWith('/README.md'))
      files.push(path)
  }
  return files
}

function checkBannedNames(rel, text) {
  const prose = rel.endsWith('.md')
  let inDont = false
  text.split('\n').forEach((line, index) => {
    if (prose) {
      if (/^#/.test(line)) inDont = DONT_HEADING.test(line)
      if (inDont) return
      if (rel === HUB_REL && /^\|/.test(line)) return
    }
    const patterns = prose ? [BANNED] : [BANNED, BANNED_CODE_ONLY]
    for (const pattern of patterns) {
      pattern.lastIndex = 0
      for (const match of line.matchAll(pattern)) {
        if (prose && NEGATED.test(line.slice(0, match.index))) continue
        errors.push(
          `${rel}:${index + 1}: banned name "${match[0]}" (see .agents/rules.md "Public names")`,
        )
      }
    }
  })
}

for (const path of await bannedNameTargets()) {
  if (!/\.(?:ts|tsx|mts|cts|js|mjs|cjs|astro|md)$/.test(path)) continue
  checkBannedNames(relative(root, path), await readFile(path, 'utf8'))
}

// Backticked exported identifiers in a skill's "## API" section (`stream()` →
// `stream`; `./stdio`, `"."`, `.call`, and option sketches are not symbols).
const IDENT = /^[A-Za-z_$][\w$]*(?:\(\))?$/
function apiSymbols(skill) {
  const section = skill.match(/^## API[ \t]*$([\s\S]*?)(?=^## |(?![\s\S]))/m)
  if (!section) return null
  const out = new Set()
  for (const [, token] of section[1].matchAll(/`([^`]+)`/g)) {
    if (IDENT.test(token)) out.add(token.replace(/\(\)$/, ''))
  }
  return out
}

for (const name of published) {
  const skillRel = `${name}/agent/${name}.md`
  let skill
  let readme
  try {
    skill = await readFile(join(packagesDir, skillRel), 'utf8')
    readme = await readFile(join(packagesDir, name, 'README.md'), 'utf8')
  } catch {
    if (skill === undefined) continue // reported by checkAgentDoc
    errors.push(`${name}: missing README.md`)
    continue
  }
  const symbols = apiSymbols(skill)
  if (!symbols) {
    errors.push(`${skillRel}: missing "## API" section`)
    continue
  }
  for (const symbol of symbols) {
    const escaped = symbol.replace(/\$/g, '\\$')
    const mentioned = new RegExp(`(?<![\\w$])${escaped}(?![\\w$])`).test(readme)
    if (!mentioned) {
      errors.push(
        `${name}: README.md does not mention ${symbol} (listed in agent doc API)`,
      )
    }
  }
}

const indexRel = 'skills/README.md'
const skillsDir = join(root, 'skills')
try {
  const index = await readFile(join(root, indexRel), 'utf8')
  for (const name of published) {
    const path = `packages/${name}/agent/${name}.md`
    if (!index.includes(path)) {
      errors.push(`${indexRel}: must list ${path}`)
    }
  }
  if (!index.includes('packages/contract/agent/ts-pf.md')) {
    errors.push(`${indexRel}: must list packages/contract/agent/ts-pf.md`)
  }
  if (!index.includes('packages/contract/skills/ts-pf/')) {
    errors.push(`${indexRel}: must list packages/contract/skills/ts-pf/`)
  }
  const stack = [skillsDir]
  while (stack.length > 0) {
    const dir = stack.pop()
    const items = await readdir(dir, { withFileTypes: true })
    for (const item of items) {
      const itemPath = join(dir, item.name)
      if (item.isDirectory()) {
        stack.push(itemPath)
      } else if (item.name === 'SKILL.md') {
        errors.push(`${indexRel}: must not contain SKILL.md (index only)`)
      }
    }
  }
} catch {
  errors.push(`missing ${indexRel}`)
}

if (errors.length > 0) {
  console.error(errors.join('\n'))
  process.exit(1)
}

console.log(`ok: ${checked} packages`)
