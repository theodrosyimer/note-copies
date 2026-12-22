// src/slices/check-copies/check-copies.ts
//
// `note-copies copy check`: whether every copy the configuration lists is what its converter gives
// from its note, read from the working tree, the bytes a commit carries. It answers the copies it
// checked, or a failure per copy at fault: a copy that differs names its first differing line, the
// part that differs and, as its fix, the configuration's sync command. A missing vault folder is
// refused, unless ALLOW_MISSING_NOTES_VAULT is 1, and no other value: the check then answers that
// it checked nothing, for a machine without the vault.

import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

import type { Answer, Failure } from '@thyi/command-line'

import { FAILURES_FIX } from '#/shared/failures-fix'
import type { NoteCopiesConfiguration } from '#/shared/note-copies-configuration.schema'
import { CONFIGURATION_FILE } from '#/shared/note-copies-configuration.schema'
import type { ExpectedCopy, NotesRead } from '#/shared/read-notes'
import { readNotes } from '#/shared/read-notes'
import type { Environment } from '#/shared/resolve-vault-folder'
import { DEFAULT_NOTES_VAULT, NOTES_VAULT_VARIABLE } from '#/shared/resolve-vault-folder'
import { splitFrontmatter } from '#/shared/split-frontmatter'
import { refuseMissingVault, refuseRelativeVault } from '#/shared/vault-faults'

export type CheckAnswer = Answer<'copies-not-current' | 'vault-missing' | 'vault-path-relative'>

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
): ReadonlyArray<Failure> => {
  const copyPath = join(root, copy.copy)

  if (!existsSync(copyPath))
    return [
      {
        rule: 'copy-missing',
        path: copy.copy,
        problem: `is missing, where the vault note ${copy.note} gives it`,
        fix: `run ${syncCommand}`,
        see: CONFIGURATION_FILE,
      },
    ]

  const actual = readFileSync(copyPath, 'utf8')
  const difference = describeDifference(actual, copy)

  if (difference === null) return []

  const line = findFirstDifferentLine(actual, `${copy.frontmatter}${copy.body}`)

  return [
    {
      rule: 'copy-differs',
      path: copy.copy,
      problem: `differs from line ${line}, in ${difference}, from what the vault note ${copy.note} gives`,
      fix: `edit the vault note, never this copy, then run ${syncCommand}`,
      see: CONFIGURATION_FILE,
    },
  ]
}

const answerMissingVault = (folder: string, environment: Environment): CheckAnswer => {
  const missing = `the notes vault ${folder} is missing`

  if (environment[ALLOW_MISSING_NOTES_VAULT_VARIABLE] !== '1')
    return refuseMissingVault(
      `${missing}, so no copy can be checked against it`,
      `set ${NOTES_VAULT_VARIABLE} to the vault's folder (default ${DEFAULT_NOTES_VAULT}), or set ${ALLOW_MISSING_NOTES_VAULT_VARIABLE}=1 to skip this check on a machine without the vault`,
    )

  const skipped = `${missing} and ${ALLOW_MISSING_NOTES_VAULT_VARIABLE}=1, so no copy was checked against it`

  return { _tag: 'Done', value: { checked: [], skipped }, text: [`skipped: ${skipped}`] }
}

const answerNotesRead = (
  root: string,
  configuration: NoteCopiesConfiguration,
  read: Extract<NotesRead, { readonly _tag: 'NotesRead' }>,
): CheckAnswer => {
  const failures = [
    ...read.failures,
    ...read.expected.flatMap((copy) => checkCopy(root, configuration.syncCommand, copy)),
  ]

  if (failures.length > 0)
    return {
      _tag: 'Refused',
      fault: {
        code: 'copies-not-current',
        problem: `copies that are not what their vault notes give: ${failures.length}`,
        fix: FAILURES_FIX,
        failures,
      },
    }

  const checked = configuration.copies.map(({ copy }) => copy)

  return { _tag: 'Done', value: { checked }, text: checked.map((copy) => `checked ${copy}`) }
}

export const runCheck = ({
  root,
  environment,
  configuration,
}: {
  readonly root: string
  readonly environment: Environment
  readonly configuration: NoteCopiesConfiguration
}): CheckAnswer => {
  const read = readNotes(environment, configuration)

  switch (read._tag) {
    case 'NotesVaultRelative':
      return refuseRelativeVault(read.value)
    case 'NotesVaultMissing':
      return answerMissingVault(read.folder, environment)
    case 'NotesRead':
      return answerNotesRead(root, configuration, read)
  }
}
