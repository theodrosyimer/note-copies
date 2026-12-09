// src/resolve-vault-folder.ts
//
// The notes vault's folder: NOTES_VAULT, else ~/Dropbox/notes, with a leading `~` resolved against
// the environment's HOME (the user's home folder when HOME is unset). A value still relative after
// that is refused rather than read against whatever folder the command runs from.

import { homedir } from 'node:os'
import { isAbsolute, join } from 'node:path'

import { DEFAULT_NOTES_VAULT, NOTES_VAULT_VARIABLE } from '#/note-copy-list'

export type VaultFolder =
  | { readonly _tag: 'VaultFolderResolved'; readonly folder: string }
  | { readonly _tag: 'VaultFolderRelative'; readonly value: string }

const expandHome = (value: string, home: string): string => {
  if (value === '~') return home

  if (value.startsWith('~/')) return join(home, value.substring('~/'.length))

  return value
}

export const resolveVaultFolder = (
  environment: Readonly<Record<string, string | undefined>>,
): VaultFolder => {
  const value = environment[NOTES_VAULT_VARIABLE] ?? DEFAULT_NOTES_VAULT
  const folder = expandHome(value, environment['HOME'] ?? homedir())

  if (!isAbsolute(folder)) return { _tag: 'VaultFolderRelative', value }

  return { _tag: 'VaultFolderResolved', folder }
}
