#!/usr/bin/env node
// src/cli.ts
//
// The note-copies command line, run from the repository's root:
//
//   note-copies check   fails on a copy that differs from what its note gives (check-copies)
//   note-copies sync    writes each copy that differs from its note (sync-copies)
//
// Both read the repository's `note-copies.config.ts` first (read-configuration); a configuration
// it refuses stops the command with exit 1. Anything else prints the usage on standard error and
// exits 1.

import { runCheck } from '#/slices/check-copies/check-copies'
import { readConfiguration } from '#/slices/read-configuration/read-configuration'
import { runSync } from '#/slices/sync-copies/sync-copies'

const USAGE = 'usage: note-copies check | note-copies sync\n'

const COMMAND_BY_NAME = new Map([
  ['check', runCheck],
  ['sync', runSync],
])

const command = COMMAND_BY_NAME.get(process.argv.slice(2).join(' '))

const run = async (): Promise<number> => {
  if (command === undefined) {
    process.stderr.write(USAGE)

    return 1
  }

  const read = await readConfiguration(process.cwd())

  if (read._tag === 'ConfigurationRefused') {
    process.stdout.write(`${read.reason}\n`)

    return 1
  }

  const answer = command({
    root: process.cwd(),
    environment: process.env,
    configuration: read.configuration,
  })

  process.stdout.write(answer.output)

  return answer.exit
}

process.exitCode = await run()
