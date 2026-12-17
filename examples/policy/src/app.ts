import { createImplementer } from '@ts-pf/server'
import { contract } from './contract.js'
import { enforcePolicy, type Identity } from './policy.js'

export type AppContext = { identity?: Identity }

const locations = [{ id: 1, name: 'HQ' }]

const impl = createImplementer(contract).$context<AppContext>()
const root = impl.use(enforcePolicy)

export const app = root.router({
  health: root.health.handler(() => ({ ok: true })),
  locations: {
    list: root.locations.list.handler(({ input }) =>
      locations.slice(0, input.limit),
    ),
    create: root.locations.create.handler(({ input }) => {
      const location = { id: locations.length + 1, name: input.name }
      locations.push(location)
      return location
    }),
  },
  debug: root.debug.handler(() => 'internal state'),
})
