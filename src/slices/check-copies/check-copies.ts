// src/slices/check-copies/check-copies.ts
//
// `note-copies check`: whether every copy the configuration lists is what its converter gives from
// its note, read from the working tree, the bytes a commit carries. A difference is a fault at the
// copy's first differing line, naming the part that differs and the configuration's sync command
// as the way out. The exit status is 0 in sync, 1 on a fault or a relative NOTES_VAULT, 3 when
// the vault folder is missing — which ALLOW_MISSING_NOTES_VAULT=1, and no other value, turns into
// 0 with a `skipped:` line, for a machine without the vault.

import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

import type { NoteCopiesConfiguration } from '#/shared/note-copies-configuration.schema'
import type { CommandAnswer, CopyFault, ExpectedCopy, NotesRead } from '#/shared/read-notes'
import {
  MISSING_VAULT_EXIT,
  describeFaults,
  describeRelativeVault,
  readNotes,
} from '#/shared/read-notes'
import type { Environment } from '#/shared/resolve-vault-folder'
import { DEFAULT_NOTES_VAULT, NOTES_VAULT_VARIABLE } from '#/shared/resolve-vault-folder'
import { splitFrontmatter } from '#/shared/split-frontmatter'

export const ALLOW_MISSING_NOTES_VAULT_VARIABLE = 'ALLOW_MISSING_NOTES_VAULT'

const findFirstDifferentLine = (actual: string, expected: string): number => {
  const actualLines = actual.split('\n')
  const expectedLines = expected.split('\n')
  const index = actualLines.findIndex((line, position) => line !== expectedLines[position])

  // Every line matches: the copy lacks the line break that ends its last line.
  if (index === -1) return actualLines.length

  return index + 1
}

const describeDifference = (actual: string, copy: ExpectedCopy): string | null => {
  const split = splitFrontmatter(actual)
  const frontmatter = split._tag === 'Frontmatter' ? split.block : ''
  const body = actual.substring(frontmatter.length)
  const parts = [
    ...(frontmatter === copy.frontmatter ? [] : ['its frontmatter']),
    ...(body === copy.body ? [] : ['its body']),
  ]

  if (parts.length === 0) return null

  return parts.join(' and ')
}

const checkCopy = (
  root: string,
  syncCommand: string,
  copy: ExpectedCopy,
): ReadonlyArray<CopyFault> => {
  const copyPath = join(root, copy.copy)

  if (!existsSync(copyPath))
    return [
      {
        copy: copy.copy,
        line: 0,
        message: `is missing: run ${syncCommand} to write it from the vault note ${copy.note}`,
      },
    ]

  const actual = readFileSync(copyPath, 'utf8')
  const difference = describeDifference(actual, copy)

  if (difference === null) return []

  return [
    {
      copy: copy.copy,
      line: findFirstDifferentLine(actual, `${copy.frontmatter}${copy.body}`),
      message: `differs in ${difference} from what the vault note ${copy.note} gives: edit the vault note, never this copy, then run ${syncCommand}`,
    },
  ]
}

const answerMissingVault = (folder: string, environment: Environment): CommandAnswer => {
  const missing = `the notes vault ${folder} is missing`

  if (environment[ALLOW_MISSING_NOTES_VAULT_VARIABLE] === '1')
    return {
      output: `skipped: ${missing} and ${ALLOW_MISSING_NOTES_VAULT_VARIABLE}=1, so the note copies were not checked against it\n`,
      exit: 0,
    }

  return {
    output: `${missing}, so the note copies cannot be checked against it: set ${NOTES_VAULT_VARIABLE} to the vault's folder (default ${DEFAULT_NOTES_VAULT}), or set ${ALLOW_MISSING_NOTES_VAULT_VARIABLE}=1 to skip this check on a machine without the vault\n`,
    exit: MISSING_VAULT_EXIT,
  }
}

const answerNotesRead = (
  root: string,
  configuration: NoteCopiesConfiguration,
  read: Extract<NotesRead, { readonly _tag: 'NotesRead' }>,
): CommandAnswer => {
  const order = configuration.copies.map(({ copy }) => copy)
  const faults = [
    ...read.faults,
    ...read.expected.flatMap((copy) => checkCopy(root, configuration.syncCommand, copy)),
  ].toSorted((first, second) => order.indexOf(first.copy) - order.indexOf(second.copy))

  if (faults.length > 0) return { output: describeFaults(faults), exit: 1 }

  return { output: '', exit: 0 }
}

export const runCheck = ({
  root,
  environment,
  configuration,
}: {
  readonly root: string
  readonly environment: Environment
  readonly configuration: NoteCopiesConfiguration
}): CommandAnswer => {
  const read = readNotes(environment, configuration)

  switch (read._tag) {
    case 'NotesVaultRelative':
      return { output: describeRelativeVault(read.value), exit: 1 }
    case 'NotesVaultMissing':
      return answerMissingVault(read.folder, environment)
    case 'NotesRead':
      return answerNotesRead(root, configuration, read)
  }
}
