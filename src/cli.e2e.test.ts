import { spawnSync } from 'node:child_process'
import { mkdirSync, symlinkSync } from 'node:fs'
import { dirname, join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { CACHING_COPY, CACHING_NOTE, CACHING_NOTE_TEXT, CACHING_RULE } from '#/test/note.fixture'
import { createPackageConfigurationFileFixture } from '#/test/package-configuration-file.fixture'
import type { ScratchRepository } from '#/test/scratch-repository.fixture'
import { createScratchRepositoryFixture } from '#/test/scratch-repository.fixture'

const PACKAGE_ROOT = join(import.meta.dirname, '..')

// The command line from its source, or, on the compiled output, as the package ships it and as
// Node resolves it in a repository that installed it
const CLI =
  process.env['TEST_COMPILED_OUTPUT'] === undefined
    ? ['--conditions=@repo/source', join(PACKAGE_ROOT, 'src/cli.ts')]
    : [join(PACKAGE_ROOT, 'dist/cli.js')]

// An answer as the command line prints it: one line of JSON.
const printLine = (answer: unknown): string => `${JSON.stringify(answer)}\n`

// The package, as a repository that installed it holds it: its configuration imports it by name.
const installPackage = (repository: ScratchRepository): void => {
  const link = join(repository.root, 'node_modules/@thyi/note-copies')

  mkdirSync(dirname(link), { recursive: true })
  symlinkSync(PACKAGE_ROOT, link, 'dir')
  repository.write('package.json', '{ "type": "module" }\n')
}

const runCommandLine = (repository: ScratchRepository, commandArguments: ReadonlyArray<string>) => {
  const run = spawnSync(process.execPath, [...CLI, ...commandArguments], {
    cwd: repository.root,
    env: repository.createEnvironment(),
    encoding: 'utf8',
  })

  return { stdout: run.stdout, stderr: run.stderr, exit: run.status }
}

describe('note-copies/note-copies/run-command', () => {
  describe('Scenario: note-copies copy check checks the repository it runs in', () => {
    it("checks the copies the repository's configuration lists, answers them and exits 0", () => {
      using repository = createScratchRepositoryFixture()

      installPackage(repository)
      repository.write(
        'note-copies.config.ts',
        createPackageConfigurationFileFixture([{ note: CACHING_NOTE, copy: CACHING_COPY }]),
      )
      repository.writeNote(CACHING_NOTE, CACHING_NOTE_TEXT)
      repository.write(CACHING_COPY, CACHING_RULE)

      expect(runCommandLine(repository, ['copy', 'check'])).toEqual({
        stdout: printLine({ checked: [CACHING_COPY] }),
        stderr: '',
        exit: 0,
      })
    })
  })

  describe('Scenario: note-copies copy sync writes the copies of the repository it runs in', () => {
    it("writes the copies the repository's configuration lists, answers them and exits 0", () => {
      using repository = createScratchRepositoryFixture()

      installPackage(repository)
      repository.write(
        'note-copies.config.ts',
        createPackageConfigurationFileFixture([{ note: CACHING_NOTE, copy: CACHING_COPY }]),
      )
      repository.writeNote(CACHING_NOTE, CACHING_NOTE_TEXT)

      expect(runCommandLine(repository, ['copy', 'sync'])).toEqual({
        stdout: printLine({ written: [{ copy: CACHING_COPY, note: CACHING_NOTE }] }),
        stderr: '',
        exit: 0,
      })
    })
  })

  describe('Scenario: A refused configuration stops the command', () => {
    it('answers why the configuration is refused and exits 1', () => {
      using repository = createScratchRepositoryFixture()

      expect(runCommandLine(repository, ['copy', 'check'])).toEqual({
        stdout: printLine({
          error: {
            code: 'configuration-invalid',
            problem: "note-copies.config.ts is missing from the repository's root",
            fix: 'write it there, its default export defineNoteCopies({ copies: [...] })',
            see: 'https://github.com/theodrosyimer/note-copies#use-it-in-a-repository',
          },
        }),
        stderr: '',
        exit: 1,
      })
    })
  })

  describe('Scenario: An unknown command names the commands', () => {
    it('answers the usage error, whose fix names both commands, and exits 2 for the old check', () => {
      using repository = createScratchRepositoryFixture()

      expect(runCommandLine(repository, ['check'])).toEqual({
        stdout: printLine({
          error: {
            code: 'usage',
            problem: 'check is no command',
            fix: 'run note-copies copy check [--text], or note-copies copy sync [--text]',
          },
        }),
        stderr: '',
        exit: 2,
      })
    })
  })

  describe('Scenario: A configuration names every converter the package exports', () => {
    it('writes a rule and a page, each through the converter the configuration names', () => {
      using repository = createScratchRepositoryFixture()

      installPackage(repository)
      repository.write(
        'note-copies.config.ts',
        createPackageConfigurationFileFixture([
          { note: CACHING_NOTE, copy: CACHING_COPY },
          { note: CACHING_NOTE, copy: 'docs/caching.md', converter: 'convertToRepositoryPage' },
        ]),
      )
      repository.writeNote(CACHING_NOTE, CACHING_NOTE_TEXT)

      expect({
        exit: runCommandLine(repository, ['copy', 'sync']).exit,
        copies: [repository.read(CACHING_COPY), repository.read('docs/caching.md')],
      }).toEqual({
        exit: 0,
        copies: [CACHING_RULE, '# Caching Rules\n\nCaching lives in infrastructure.\n'],
      })
    })
  })
})
