import { procedure, router } from '@ts-pf/contract'
import { z } from 'zod'
import { api } from './policy.js'

const Location = z.object({ id: z.number(), name: z.string() })

export const contract = router({
  health: procedure
    .output(z.object({ ok: z.boolean() }))
    .meta(api({ scopes: [], rateTier: 'standard' })),
  locations: {
    list: procedure
      .input(z.object({ limit: z.number().int().min(1).max(100) }))
      .output(z.array(Location))
      .meta(api({ scopes: ['locations:read'], rateTier: 'standard' })),
    create: procedure
      .input(z.object({ name: z.string().min(1) }))
      .output(Location)
      .meta(api({ scopes: ['locations:write'], rateTier: 'strict' })),
  },
  // No policy declared: the root middleware refuses every call.
  debug: procedure.output(z.string()),
})
