import { createIntegrationProject } from '@thyi/test-config'

export default createIntegrationProject({
  name: 'note-copies-integration',
  root: import.meta.dirname,
  include: ['src/**/*.integration.test.ts'],
})
