// src/slices/sync-copies/sync-copies.ts
//
// `note-copies copy sync`: writes each copy the configuration lists that differs from what its
// converter gives from its note, creating its folders, and answers the copies it wrote; a copy
// already equal is left untouched. While any note is missing or refused it writes nothing at all
// and answers a failure for each. A missing vault is refused whatever ALLOW_MISSING_NOTES_VAULT
// says, since the sync has nothing to write from.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

import type { Answer } from '@thyi/command-line'

import { FAILURES_FIX } from '#/shared/failures-fix'
import type { NoteCopiesConfiguration } from '#/shared/note-copies-configuration.schema'
import type { ExpectedCopy } from '#/shared/read-notes'
import { readNotes } from '#/shared/read-notes'
import type { Environment } from '#/shared/resolve-vault-folder'
import { DEFAULT_NOTES_VAULT, NOTES_VAULT_VARIABLE } from '#/shared/resolve-vault-folder'
import { refuseMissingVault, refuseRelativeVault } from '#/shared/vault-faults'

export type SyncAnswer = Answer<'notes-unusable' | 'vault-missing' | 'vault-path-relative'>

type WrittenCopy = { readonly copy: string; readonly note: string }

const writeCopy = (root: string, copy: ExpectedCopy): ReadonlyArray<WrittenCopy> => {
  const copyPath = join(root, copy.copy)
  const text = `${copy.frontmatter}${copy.body}`

  if (existsSync(copyPath) && readFileSync(copyPath, 'utf8') === text) return []

  mkdirSync(dirname(copyPath), { recursive: true })
  writeFileSync(copyPath, text)

  return [{ copy: copy.copy, note: copy.note }]
}

const answerWritten = (written: ReadonlyArray<WrittenCopy>): SyncAnswer => ({
  _tag: 'Done',
  value: { written },
  text:
    written.length === 0
      ? ['wrote nothing: every copy is what its note gives']
      : written.map(({ copy, note }) => `wrote ${copy} from ${note}`),
})

export const runSync = ({
  root,
  environment,
  configuration,
}: {
  readonly root: string
  readonly environment: Environment
  readonly configuration: NoteCopiesConfiguration
}): SyncAnswer => {
  const read = readNotes(environment, configuration)

  switch (read._tag) {
    case 'NotesVaultRelative':
      return refuseRelativeVault(read.value)
    case 'NotesVaultMissing':
      return refuseMissingVault(
        `the notes vault ${read.folder} is missing, so no copy can be written from it`,
        `set ${NOTES_VAULT_VARIABLE} to the vault's folder (default ${DEFAULT_NOTES_VAULT})`,
      )
    case 'NotesRead':
      if (read.failures.length > 0)
        return {
          _tag: 'Refused',
          fault: {
            code: 'notes-unusable',
            problem: `vault notes that give no copy: ${read.failures.length}, so nothing was written`,
            fix: FAILURES_FIX,
            failures: read.failures,
          },
        }

      return answerWritten(read.expected.flatMap((copy) => writeCopy(root, copy)))
  }
}
