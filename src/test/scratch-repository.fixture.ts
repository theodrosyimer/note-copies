// src/test/scratch-repository.fixture.ts
//
// A scratch folder standing for a repository and its owner's home, removed when it is disposed:
// files are written by path from its root and read back, a missing one as null so a test fails
// on its assertion rather than on the read, and `createEnvironment` gives the process environment
// with HOME inside it and neither NOTES_VAULT nor ALLOW_MISSING_NOTES_VAULT set, so the vault is
// `<root>/home/Dropbox/notes` unless a test says otherwise. Its root is a real path (macOS's /var
// is a link to /private/var), so the paths the command prints match the ones a test builds from it.

import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'

export type ScratchEnvironment = Readonly<Record<string, string | undefined>>

export interface ScratchRepository extends Disposable {
  readonly root: string
  readonly vault: string
  readonly write: (path: string, content: string) => void
  readonly writeNote: (note: string, content: string) => void
  readonly read: (path: string) => string | null
  readonly createEnvironment: (overrides?: Readonly<Record<string, string>>) => ScratchEnvironment
}

export const DEFAULT_VAULT = 'home/Dropbox/notes'

export const createScratchRepositoryFixture = (): ScratchRepository => {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'note-copies-')))

  const write = (path: string, content: string): void => {
    mkdirSync(dirname(join(root, path)), { recursive: true })
    writeFileSync(join(root, path), content)
  }

  return {
    root,
    vault: join(root, DEFAULT_VAULT),
    write,
    writeNote: (note, content) => {
      write(`${DEFAULT_VAULT}/${note}`, content)
    },
    read: (path) => (existsSync(join(root, path)) ? readFileSync(join(root, path), 'utf8') : null),
    createEnvironment: (overrides = {}) => ({
      ...process.env,
      HOME: join(root, 'home'),
      NOTES_VAULT: undefined,
      ALLOW_MISSING_NOTES_VAULT: undefined,
      ...overrides,
    }),
    [Symbol.dispose]: () => {
      rmSync(root, { recursive: true, force: true })
    },
  }
}
