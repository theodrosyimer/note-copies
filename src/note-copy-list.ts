// src/note-copy-list.ts
//
// What the note copies are: each vault note that is a source of truth (its path inside the notes
// vault) and the rule it is copied to one way (its path from the repository's root), and where the
// vault is. The vault is the folder NOTES_VAULT names — an absolute path, or one starting with `~/`,
// resolved against HOME — else ~/Dropbox/notes. ALLOW_MISSING_NOTES_VAULT=1 lets the check pass on a
// machine without the vault; any other value leaves it refusing. Copying one more note is one more
// entry here.
//
// The list is still claude-code's, as it was moved from claude-code's
// fitness/single-source/vault-copies/vault-copy-list.mts: each repository giving its own list is
// step 2 of plan.md.

export type NoteCopy = { readonly note: string; readonly rule: string }

export const NOTE_COPIES = [
  { note: 'programming/20261103131500-code-architecture.md', rule: 'rules/code-architecture.md' },
  { note: 'programming/20261103131501-naming-conventions.md', rule: 'rules/naming-conventions.md' },
  {
    note: 'programming/20261115161314-expo-monorepo-vitest-reference.md',
    rule: 'skills/frontend-architecture/references/running-tests.md',
  },
  { note: '@inbox/20261029120640-caching-rules.md', rule: 'rules/caching.md' },
  {
    note: 'programming/20261208222300-environments-and-deployment-environments.md',
    rule: 'rules/environments.md',
  },
  {
    note: 'programming/20261209141651-set-up-1password-for-a-project.md',
    rule: 'rules/set-up-1password.md',
  },
  {
    note: 'programming/20261209185732-package-contract-and-its-reference.md',
    rule: 'rules/package-contract-and-its-reference.md',
  },
] as const satisfies ReadonlyArray<NoteCopy>

export const NOTES_VAULT_VARIABLE = 'NOTES_VAULT'

export const DEFAULT_NOTES_VAULT = '~/Dropbox/notes'

export const ALLOW_MISSING_NOTES_VAULT_VARIABLE = 'ALLOW_MISSING_NOTES_VAULT'
