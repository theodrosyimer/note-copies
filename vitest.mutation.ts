// The mutation run's tests (`pnpm mutate`, stryker.config.json): the unit tests, which Stryker runs
// once per mutant. cli.e2e.test.ts runs the command line as a separate process, which never sees
// the mutant Stryker switches on, so it takes no part.

import { defineConfig, mergeConfig } from 'vitest/config'

import base from './vitest.config.ts'

export default mergeConfig(
  base,
  defineConfig({ test: { exclude: ['src/**/*.e2e.test.ts', 'node_modules/**'] } }),
)
