// src/shared/read-notes.ts
//
// What the check and the sync both start from: the vault's folder, then, for each copy the
// configuration lists, in its order, what its converter gives from its note. A note that is missing
// or that its converter refuses is a fault of its copy; a vault folder that is relative or missing
// is an answer of its own, since no note can be read from it.

import { existsSync, readFileSync, statSync } from 'node:fs'
import { isAbsolute, join } from 'node:path'

import type { ConverterContext } from '#/shared/note-conversion'
import type { NoteCopiesConfiguration, NoteCopy } from '#/shared/note-copies-configuration.schema'
import { CONFIGURATION_FILE } from '#/shared/note-copies-configuration.schema'
import type { Environment } from '#/shared/resolve-vault-folder'
import { resolveVaultFolder } from '#/shared/resolve-vault-folder'

export type CopyFault = { readonly copy: string; readonly line: number; readonly message: string }

export interface ExpectedCopy extends NoteCopy {
  readonly notePath: string
  readonly frontmatter: string
  readonly body: string
}

export type NotesRead =
  | { readonly _tag: 'NotesVaultRelative'; readonly value: string }
  | { readonly _tag: 'NotesVaultMissing'; readonly folder: string }
  | {
      readonly _tag: 'NotesRead'
      readonly expected: ReadonlyArray<ExpectedCopy>
      readonly faults: ReadonlyArray<CopyFault>
    }

export type CommandAnswer = { readonly output: string; readonly exit: number }

// A missing vault exits 3, apart from a fault's 1: 2 is Claude Code's blocking hook status and
// the shell's usage-error status.
export const MISSING_VAULT_EXIT = 3

const isFolder = (path: string): boolean =>
  statSync(path, { throwIfNoEntry: false })?.isDirectory() === true

const readNote = (
  folder: string,
  copy: NoteCopy,
  copies: ConverterContext['copies'],
): ExpectedCopy | CopyFault => {
  const notePath = join(folder, copy.note)

  if (!existsSync(notePath))
    return {
      copy: copy.copy,
      line: 0,
      message: `its vault note ${notePath} is missing: restore the note, or change the copies in ${CONFIGURATION_FILE}`,
    }

  const conversion = copy.converter(readFileSync(notePath, 'utf8'), { copy: copy.copy, copies })

  if (conversion._tag === 'NoteRefused')
    return { copy: copy.copy, line: 0, message: `its vault note ${notePath} ${conversion.reason}` }

  return { ...copy, notePath, frontmatter: conversion.frontmatter, body: conversion.body }
}

export const readNotes = (
  environment: Environment,
  configuration: NoteCopiesConfiguration,
): NotesRead => {
  const folder = resolveVaultFolder(environment)

  if (!isAbsolute(folder)) return { _tag: 'NotesVaultRelative', value: folder }

  if (!isFolder(folder)) return { _tag: 'NotesVaultMissing', folder }

  const copies = configuration.copies.map(({ note, copy }) => ({ note, copy }))
  const read = configuration.copies.map((copy) => readNote(folder, copy, copies))

  return {
    _tag: 'NotesRead',
    expected: read.filter((item): item is ExpectedCopy => 'notePath' in item),
    faults: read.filter((item): item is CopyFault => 'message' in item),
  }
}

export const describeFaults = (faults: ReadonlyArray<CopyFault>): string =>
  faults.map(({ copy, line, message }) => `${copy}:${String(line)}: ${message}\n`).join('')

export const describeRelativeVault = (value: string): string =>
  `NOTES_VAULT is ${value}, a relative path: set it to an absolute path or one starting with ~/\n`
