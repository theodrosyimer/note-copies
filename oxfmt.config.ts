import { oxfmtConfig } from '@thyi/oxc-config/oxfmt'
import { defineConfig } from 'oxfmt'

export default defineConfig({
  ...oxfmtConfig,
  ignorePatterns: ['pnpm-lock.yaml', '.prd', 'prd.json'],
})
