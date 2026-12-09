// src/note-copies.ts
//
// The note copies (their record: note-copies.decisions.json beside it): each rule listed in
// note-copy-list.ts is the one-way copy of its vault note, as convert-note-to-rule.ts gives it.
// In `check` mode it answers whether every copy on disk is that rule, each difference a fault at the
// copy's first differing line, naming the part that differs; in `write` mode it writes every copy
// that differs and answers which, and writes nothing while any note is refused. Either way, a note
// that is missing or refused is a fault of its copy, a vault folder that is missing or relative is an
// answer of its own, and the copies are read from the working tree.

import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

import { convertNoteToRule } from '#/convert-note-to-rule'
import type { NoteCopy } from '#/note-copy-list'
import { NOTE_COPIES } from '#/note-copy-list'
import { resolveVaultFolder } from '#/resolve-vault-folder'
import { splitFrontmatter } from '#/split-frontmatter'

export type NoteCopiesMode = 'check' | 'write'

export type NoteCopyFault = {
  readonly file: string
  readonly line: number
  readonly message: string
}

export type WrittenCopy = { readonly rule: string; readonly note: string }

export type NoteCopiesReport =
  | { readonly _tag: 'NoteCopiesInSync' }
  | { readonly _tag: 'NoteCopiesWritten'; readonly written: ReadonlyArray<WrittenCopy> }
  | { readonly _tag: 'NoteCopiesFaulted'; readonly faults: ReadonlyArray<NoteCopyFault> }
  | { readonly _tag: 'NotesVaultMissing'; readonly folder: string }
  | { readonly _tag: 'NotesVaultRelative'; readonly value: string }

type ExpectedCopy = NoteCopy & {
  readonly notePath: string
  readonly frontmatter: string
  readonly body: string
}

type Expectations = {
  readonly expected: ReadonlyArray<ExpectedCopy>
  readonly faults: ReadonlyArray<NoteCopyFault>
}

const SYNC_COMMAND = 'pnpm sync:vault-copies'

const COPY_LIST = 'src/note-copy-list.ts'

const isFolder = (path: string): boolean =>
  statSync(path, { throwIfNoEntry: false })?.isDirectory() === true

const readExpectations = (folder: string): Expectations =>
  NOTE_COPIES.reduce<Expectations>(
    (found, copy) => {
      const notePath = join(folder, copy.note)

      if (!existsSync(notePath)) {
        const message = `its vault note ${notePath} is missing: restore the note, or change the copy list in ${COPY_LIST}`

        return { ...found, faults: [...found.faults, { file: copy.rule, line: 0, message }] }
      }

      const conversion = convertNoteToRule(readFileSync(notePath, 'utf8'))

      if (conversion._tag === 'NoteRefused') {
        const message = `its vault note ${notePath} ${conversion.reason}`

        return { ...found, faults: [...found.faults, { file: copy.rule, line: 0, message }] }
      }

      return {
        ...found,
        expected: [
          ...found.expected,
          { ...copy, notePath, frontmatter: conversion.frontmatter, body: conversion.body },
        ],
      }
    },
    { expected: [], faults: [] },
  )

const findFirstDifferentLine = (actual: string, expected: string): number => {
  const actualLines = actual.split('\n')
  const expectedLines = expected.split('\n')
  const index = actualLines.findIndex((line, position) => line !== expectedLines[position])

  return (index === -1 ? actualLines.length : index) + 1
}

const describeDifference = (actual: string, copy: ExpectedCopy): string | null => {
  const split = splitFrontmatter(actual)
  const frontmatter = split._tag === 'Frontmatter' ? split.block : ''
  const body = split._tag === 'UnclosedFrontmatter' ? actual : split.body
  const parts = [
    ...(frontmatter === copy.frontmatter ? [] : ['its frontmatter']),
    ...(body === copy.body ? [] : ['its body']),
  ]

  if (parts.length === 0) return null

  return parts.join(' and ')
}

const checkCopy = (root: string, copy: ExpectedCopy): ReadonlyArray<NoteCopyFault> => {
  const rulePath = join(root, copy.rule)

  if (!existsSync(rulePath))
    return [
      {
        file: copy.rule,
        line: 0,
        message: `is missing: run ${SYNC_COMMAND} to write it from the vault note ${copy.note}`,
      },
    ]

  const actual = readFileSync(rulePath, 'utf8')
  const difference = describeDifference(actual, copy)

  if (difference === null) return []

  return [
    {
      file: copy.rule,
      line: findFirstDifferentLine(actual, `${copy.frontmatter}${copy.body}`),
      message: `differs in ${difference} from what the vault note ${copy.note} gives: edit the vault note, never this copy, then run ${SYNC_COMMAND}`,
    },
  ]
}

const writeCopy = (root: string, copy: ExpectedCopy): ReadonlyArray<WrittenCopy> => {
  const rulePath = join(root, copy.rule)
  const text = `${copy.frontmatter}${copy.body}`

  if (existsSync(rulePath) && readFileSync(rulePath, 'utf8') === text) return []

  mkdirSync(dirname(rulePath), { recursive: true })
  writeFileSync(rulePath, text)

  return [{ rule: copy.rule, note: copy.notePath }]
}

export const runNoteCopies = (
  root: string,
  environment: Readonly<Record<string, string | undefined>>,
  mode: NoteCopiesMode,
): NoteCopiesReport => {
  const vault = resolveVaultFolder(environment)

  if (vault._tag === 'VaultFolderRelative')
    return { _tag: 'NotesVaultRelative', value: vault.value }

  if (!isFolder(vault.folder)) return { _tag: 'NotesVaultMissing', folder: vault.folder }

  const { expected, faults } = readExpectations(vault.folder)

  if (mode === 'write') {
    if (faults.length > 0) return { _tag: 'NoteCopiesFaulted', faults }

    return {
      _tag: 'NoteCopiesWritten',
      written: expected.flatMap((copy) => writeCopy(root, copy)),
    }
  }

  const allFaults = [...faults, ...expected.flatMap((copy) => checkCopy(root, copy))].toSorted(
    (first, second) =>
      NOTE_COPIES.findIndex(({ rule }) => rule === first.file) -
      NOTE_COPIES.findIndex(({ rule }) => rule === second.file),
  )

  if (allFaults.length > 0) return { _tag: 'NoteCopiesFaulted', faults: allFaults }

  return { _tag: 'NoteCopiesInSync' }
}
