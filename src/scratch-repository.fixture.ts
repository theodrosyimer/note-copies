// src/scratch-repository.fixture.ts
//
// A scratch folder standing for a repository and its owner's home, removed when it is disposed:
// files are written by path from its root. Its root is a real path (macOS's /var is a link to
// /private/var), so the paths the command prints match the ones a test builds from it.

import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'

export interface ScratchRepository extends Disposable {
  readonly root: string
  readonly write: (path: string, content: string) => void
}

export const createScratchRepositoryFixture = (): ScratchRepository => {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'note-copies-')))

  return {
    root,
    write: (path, content) => {
      mkdirSync(dirname(join(root, path)), { recursive: true })
      writeFileSync(join(root, path), content)
    },
    [Symbol.dispose]: () => {
      rmSync(root, { recursive: true, force: true })
    },
  }
}
