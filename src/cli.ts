#!/usr/bin/env node
// src/cli.ts
//
// The note-copies command line, run from the repository's root. Its commands and the faults it
// answers are `COMMAND_LINE` (`src/contracts/command-line.ts`), which the contract records; each
// command first reads the repository's `note-copies.config.ts` (read-configuration), and answers
// `configuration-invalid` for one it refuses. `@thyi/command-line`'s `answerCommandLine` reads the
// words and prints the answer: one line of JSON, or its text with `--text`.

import type { Answer } from '@thyi/command-line'
import { answerCommandLine } from '@thyi/command-line'

import { COMMAND_LINE } from '#/contracts/command-line'
import { runCheck } from '#/slices/check-copies/check-copies'
import { readConfiguration } from '#/slices/read-configuration/read-configuration'
import { runSync } from '#/slices/sync-copies/sync-copies'

const answerWithConfiguration = async <Code extends string>(
  run: (input: Parameters<typeof runCheck>[0]) => Answer<Code>,
): Promise<Answer<Code | 'configuration-invalid'>> => {
  const root = process.cwd()
  const read = await readConfiguration(root)

  if (read._tag === 'ConfigurationRefused')
    return {
      _tag: 'Refused',
      fault: {
        code: 'configuration-invalid',
        problem: read.problem,
        ...(read.fix !== undefined && { fix: read.fix }),
        see: 'https://github.com/theodrosyimer/note-copies#use-it-in-a-repository',
      },
    }

  return run({ root, environment: process.env, configuration: read.configuration })
}

await answerCommandLine(COMMAND_LINE, process.argv.slice(2), {
  'copy check': () => answerWithConfiguration(runCheck),
  'copy sync': () => answerWithConfiguration(runSync),
})
