import { STRYKER_PARENT_CONFIG } from '@thyi/test-config'

// `pnpm test:mutation`: every production line answers to a unit test, held to 100% killed.
// src/cli.ts, src/index.ts and src/shared/define-note-copies.ts are left out: only
// cli.e2e.test.ts reaches them, as a separate process the mutant switching does not reach.
// src/contracts/ is left out too: it is words, which decide nothing, and the recorded contract's
// test compares each of them.
export default {
  ...STRYKER_PARENT_CONFIG,
  mutate: [
    'src/**/*.ts',
    '!src/**/*.test.ts',
    '!src/**/*.fixture.ts',
    '!src/cli.ts',
    '!src/index.ts',
    '!src/contracts/**',
    '!src/shared/define-note-copies.ts',
  ],
  tsconfigFile: 'tsconfig.json',
  vitest: { configFile: 'vitest.config.unit.ts' },
}
