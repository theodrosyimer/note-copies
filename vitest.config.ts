import { defineConfig } from 'vitest/config'

// Tests run the TypeScript sources: the `source` condition of the `#/*` imports.
const sourceConditions = ['source', 'import', 'node', 'default']

export default defineConfig({
  resolve: { conditions: sourceConditions },
  ssr: { resolve: { conditions: sourceConditions } },
  test: { include: ['src/**/*.test.ts'] },
})
