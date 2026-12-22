// src/shared/read-notes.ts
//
// What the check and the sync both start from: the vault's folder, then, for each copy the
// configuration lists, in its order, what its converter gives from its note. A note that is missing
// or that its converter refuses is a failure of its copy; a vault folder that is relative or missing
// is an answer of its own, since no note can be read from it.

import { existsSync, readFileSync, statSync } from 'node:fs'
import { isAbsolute, join } from 'node:path'

import type { Failure } from '@thyi/command-line'

import type { ConverterContext } from '#/shared/note-conversion'
import type { NoteCopiesConfiguration, NoteCopy } from '#/shared/note-copies-configuration.schema'
import { CONFIGURATION_FILE } from '#/shared/note-copies-configuration.schema'
import type { Environment } from '#/shared/resolve-vault-folder'
import { resolveVaultFolder } from '#/shared/resolve-vault-folder'

export interface ExpectedCopy extends NoteCopy {
  readonly frontmatter: string
  readonly body: string
}

export type NotesRead =
  | { readonly _tag: 'NotesVaultRelative'; readonly value: string }
  | { readonly _tag: 'NotesVaultMissing'; readonly folder: string }
  | {
      readonly _tag: 'NotesRead'
      readonly expected: ReadonlyArray<ExpectedCopy>
      readonly failures: ReadonlyArray<Failure>
    }

const isFolder = (path: string): boolean =>
  statSync(path, { throwIfNoEntry: false })?.isDirectory() === true

const readNote = (
  folder: string,
  copy: NoteCopy,
  copies: ConverterContext['copies'],
): ExpectedCopy | Failure => {
  const notePath = join(folder, copy.note)

  if (!existsSync(notePath))
    return {
      rule: 'note-missing',
      path: copy.copy,
      problem: `its vault note ${notePath} is missing`,
      see: CONFIGURATION_FILE,
    }

  const conversion = copy.converter(readFileSync(notePath, 'utf8'), { copy: copy.copy, copies })

  if (conversion._tag === 'NoteRefused')
    return {
      rule: 'note-refused',
      path: copy.copy,
      problem: `its vault note ${notePath} ${conversion.reason}`,
      ...(conversion.fix !== undefined && { fix: conversion.fix }),
      see: CONFIGURATION_FILE,
    }

  return { ...copy, frontmatter: conversion.frontmatter, body: conversion.body }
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
    expected: read.filter((item): item is ExpectedCopy => 'converter' in item),
    failures: read.filter((item): item is Failure => 'rule' in item),
  }
}
