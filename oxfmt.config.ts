import { oxfmtConfig } from '@thyi/oxc-config/oxfmt'
import { defineConfig } from 'oxfmt'

export default defineConfig({
  ...oxfmtConfig,
  // release-it writes CHANGELOG.md in a form the format check refuses.
  ignorePatterns: ['pnpm-lock.yaml', '.prd', 'prd.json', 'CHANGELOG.md'],
})
