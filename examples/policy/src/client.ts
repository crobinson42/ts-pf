import { createClient } from '@ts-pf/client'
import { FetchLink } from '@ts-pf/client-http'
import type { contract } from './contract.js'

export function createApiClient(options: {
  token?: string
  fetch?: typeof fetch
}) {
  const headers: Record<string, string> = options.token
    ? { authorization: `Bearer ${options.token}` }
    : {}
  return createClient<typeof contract>(
    new FetchLink({
      url: 'http://localhost/rpc',
      headers,
      ...(options.fetch ? { fetch: options.fetch } : {}),
    }),
  )
}
