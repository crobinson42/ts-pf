import { FetchHandler } from '@ts-pf/server-http'
import { app } from './app.js'
import type { Identity } from './policy.js'
import { RateTierPlugin } from './rate-tier-plugin.js'

const tokens: Record<string, Identity> = {
  'reader-token': { scopes: ['locations:read'] },
  'admin-token': { scopes: ['locations:read', 'locations:write'] },
}

export const rateTier = new RateTierPlugin({ standard: 100, strict: 2 })

const handler = new FetchHandler(app, { plugins: [rateTier] })

/** Bearer token → identity. Runs only for requests the plugin let through. */
function identify(request: Request): { identity?: Identity } {
  const token = request.headers.get('authorization')?.replace(/^Bearer /, '')
  const identity = token ? tokens[token] : undefined
  return identity ? { identity } : {}
}

export default {
  async fetch(request: Request): Promise<Response> {
    const result = await handler.handle(request, {
      prefix: '/rpc',
      context: identify,
    })
    return result.matched
      ? result.response
      : new Response('Not found', { status: 404 })
  },
}
