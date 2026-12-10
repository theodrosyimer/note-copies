// src/shared/resolve-vault-folder.ts
//
// The notes vault's folder: NOTES_VAULT, else ~/Dropbox/notes, a leading `~/` resolved against
// the environment's HOME (the user's home folder when HOME is unset). The folder may still be
// relative: whoever reads the vault refuses it then, rather than read it against whatever folder
// the command runs from.

import { homedir } from 'node:os'
import { join } from 'node:path'

export type Environment = Readonly<Record<string, string | undefined>>

export const NOTES_VAULT_VARIABLE = 'NOTES_VAULT'

export const DEFAULT_NOTES_VAULT = '~/Dropbox/notes'

export const resolveVaultFolder = (environment: Environment): string => {
  const value = environment[NOTES_VAULT_VARIABLE] ?? DEFAULT_NOTES_VAULT

  if (!value.startsWith('~/')) return value

  return join(environment['HOME'] ?? homedir(), value.substring('~/'.length))
}
