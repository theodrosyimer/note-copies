// src/shared/vault-faults.ts
//
// Why neither command can read the vault: NOTES_VAULT names a relative path, or the vault's folder
// is missing. Each command says what it could not do, and its own way out.

import type { Answer } from '@thyi/command-line'

export const refuseRelativeVault = (value: string): Answer<'vault-path-relative'> => ({
  _tag: 'Refused',
  fault: {
    code: 'vault-path-relative',
    problem: `NOTES_VAULT is ${value}, a relative path`,
    fix: 'set it to an absolute path or one starting with ~/',
  },
})

export const refuseMissingVault = (problem: string, fix: string): Answer<'vault-missing'> => ({
  _tag: 'Refused',
  fault: { code: 'vault-missing', problem, fix },
})
