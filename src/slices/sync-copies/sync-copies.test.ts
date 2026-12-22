import { existsSync } from 'node:fs'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { convertToClaudeCodeRule } from '#/slices/convert-note-to-claude-code-rule/convert-note-to-claude-code-rule'
import { convertToRepositoryPage } from '#/slices/convert-note-to-repository-page/convert-note-to-repository-page'
import { runSync } from '#/slices/sync-copies/sync-copies'
import { createNoteCopiesConfigurationFixture } from '#/test/note-copies-configuration.fixture'
import {
  CACHING_COPY,
  CACHING_NOTE,
  CACHING_NOTE_TEXT,
  CACHING_RULE,
  CODE_ARCHITECTURE_COPY,
  CODE_ARCHITECTURE_NOTE,
  CODE_ARCHITECTURE_NOTE_TEXT,
  CODE_ARCHITECTURE_RULE,
  NAMING_COPY,
  NAMING_NOTE,
  NAMING_NOTE_TEXT,
  NAMING_RULE,
  RUNNING_TESTS_COPY,
  RUNNING_TESTS_NOTE,
  createNoteFixture,
} from '#/test/note.fixture'
import type { ScratchRepository } from '#/test/scratch-repository.fixture'
import { createScratchRepositoryFixture } from '#/test/scratch-repository.fixture'

const sync = (
  repository: ScratchRepository,
  configuration = createNoteCopiesConfigurationFixture(),
  environment = repository.createEnvironment(),
) => runSync({ root: repository.root, environment, configuration })

const createOneCopyConfiguration = (note: string, copy: string) =>
  createNoteCopiesConfigurationFixture({
    copies: [{ note, copy, converter: convertToClaudeCodeRule }],
  })

describe('note-copies/note-copies/sync-copies', () => {
  describe('Scenario: The sync writes a missing copy from its note', () => {
    it('writes the copy its converter gives and answers it', () => {
      using repository = createScratchRepositoryFixture()

      repository.writeNote(CACHING_NOTE, CACHING_NOTE_TEXT)

      const answer = sync(repository, createOneCopyConfiguration(CACHING_NOTE, CACHING_COPY))

      expect({ answer, copy: repository.read(CACHING_COPY) }).toEqual({
        answer: {
          _tag: 'Done',
          value: { written: [{ copy: CACHING_COPY, note: CACHING_NOTE }] },
          text: [`wrote ${CACHING_COPY} from ${CACHING_NOTE}`],
        },
        copy: CACHING_RULE,
      })
    })
  })

  describe('Scenario: The sync rewrites a copy that differs', () => {
    it('rewrites the copy from its note and answers it', () => {
      using repository = createScratchRepositoryFixture()

      repository.writeNote(CODE_ARCHITECTURE_NOTE, CODE_ARCHITECTURE_NOTE_TEXT)
      repository.write(CODE_ARCHITECTURE_COPY, 'stale\n')

      const answer = sync(
        repository,
        createOneCopyConfiguration(CODE_ARCHITECTURE_NOTE, CODE_ARCHITECTURE_COPY),
      )

      expect({ answer, copy: repository.read(CODE_ARCHITECTURE_COPY) }).toEqual({
        answer: {
          _tag: 'Done',
          value: { written: [{ copy: CODE_ARCHITECTURE_COPY, note: CODE_ARCHITECTURE_NOTE }] },
          text: [`wrote ${CODE_ARCHITECTURE_COPY} from ${CODE_ARCHITECTURE_NOTE}`],
        },
        copy: CODE_ARCHITECTURE_RULE,
      })
    })
  })

  describe('Scenario: The sync writes a copy into folders that do not exist yet', () => {
    it('creates the folders of the copy and writes it', () => {
      using repository = createScratchRepositoryFixture()

      repository.writeNote(RUNNING_TESTS_NOTE, createNoteFixture({ body: '\n# Running tests\n' }))

      const answer = sync(
        repository,
        createOneCopyConfiguration(RUNNING_TESTS_NOTE, RUNNING_TESTS_COPY),
      )

      expect({ answer, copy: repository.read(RUNNING_TESTS_COPY) }).toEqual({
        answer: {
          _tag: 'Done',
          value: { written: [{ copy: RUNNING_TESTS_COPY, note: RUNNING_TESTS_NOTE }] },
          text: [`wrote ${RUNNING_TESTS_COPY} from ${RUNNING_TESTS_NOTE}`],
        },
        copy: '# Running tests\n',
      })
    })
  })

  describe('Scenario: A second sync writes nothing', () => {
    it('answers that it wrote nothing and leaves every copy as it was', () => {
      using repository = createScratchRepositoryFixture()

      repository.writeNote(CODE_ARCHITECTURE_NOTE, CODE_ARCHITECTURE_NOTE_TEXT)
      repository.writeNote(NAMING_NOTE, NAMING_NOTE_TEXT)
      sync(repository)

      expect({
        answer: sync(repository),
        copies: [repository.read(CODE_ARCHITECTURE_COPY), repository.read(NAMING_COPY)],
      }).toEqual({
        answer: {
          _tag: 'Done',
          value: { written: [] },
          text: ['wrote nothing: every copy is what its note gives'],
        },
        copies: [CODE_ARCHITECTURE_RULE, NAMING_RULE],
      })
    })
  })

  describe('Scenario: The sync writes nothing while a note is missing', () => {
    it('names the missing note and leaves the other copy as it was', () => {
      using repository = createScratchRepositoryFixture()

      repository.writeNote(CODE_ARCHITECTURE_NOTE, CODE_ARCHITECTURE_NOTE_TEXT)
      repository.write(CODE_ARCHITECTURE_COPY, 'stale\n')

      expect({ answer: sync(repository), copy: repository.read(CODE_ARCHITECTURE_COPY) }).toEqual({
        answer: {
          _tag: 'Refused',
          fault: {
            code: 'notes-unusable',
            problem: 'vault notes that give no copy: 1, so nothing was written',
            fix: 'do the fix of each failure, or what its see says',
            failures: [
              {
                rule: 'note-missing',
                path: NAMING_COPY,
                problem: `its vault note ${join(repository.vault, NAMING_NOTE)} is missing`,
                see: 'note-copies.config.ts',
              },
            ],
          },
        },
        copy: 'stale\n',
      })
    })
  })

  describe('Scenario: The sync writes nothing while its converter refuses a note', () => {
    it("gives the converter's reason and writes no copy", () => {
      using repository = createScratchRepositoryFixture()

      repository.writeNote(CODE_ARCHITECTURE_NOTE, CODE_ARCHITECTURE_NOTE_TEXT)
      repository.writeNote(
        NAMING_NOTE,
        createNoteFixture({ frontmatter: ['claude-code-paths:', 'lang: en'], body: '' }),
      )

      expect({
        answer: sync(repository),
        written: [CODE_ARCHITECTURE_COPY, NAMING_COPY].filter((copy) =>
          existsSync(join(repository.root, copy)),
        ),
      }).toEqual({
        answer: {
          _tag: 'Refused',
          fault: {
            code: 'notes-unusable',
            problem: 'vault notes that give no copy: 1, so nothing was written',
            fix: 'do the fix of each failure, or what its see says',
            failures: [
              {
                rule: 'note-refused',
                path: NAMING_COPY,
                problem: `its vault note ${join(repository.vault, NAMING_NOTE)} lists claude-code-paths with no path`,
                fix: 'give it at least one glob, or remove the key',
                see: 'note-copies.config.ts',
              },
            ],
          },
        },
        written: [],
      })
    })
  })

  describe('Scenario: The sync refuses a missing vault', () => {
    it('says how to point at the vault, even with ALLOW_MISSING_NOTES_VAULT=1', () => {
      using repository = createScratchRepositoryFixture()

      expect(
        sync(
          repository,
          createNoteCopiesConfigurationFixture(),
          repository.createEnvironment({ ALLOW_MISSING_NOTES_VAULT: '1' }),
        ),
      ).toEqual({
        _tag: 'Refused',
        fault: {
          code: 'vault-missing',
          problem: `the notes vault ${repository.vault} is missing, so no copy can be written from it`,
          fix: "set NOTES_VAULT to the vault's folder (default ~/Dropbox/notes)",
        },
      })
    })
  })

  describe('Scenario: The sync refuses a relative NOTES_VAULT', () => {
    it('refuses a relative NOTES_VAULT', () => {
      using repository = createScratchRepositoryFixture()

      expect(
        sync(
          repository,
          createNoteCopiesConfigurationFixture(),
          repository.createEnvironment({ NOTES_VAULT: 'absolute/vault' }),
        ),
      ).toEqual({
        _tag: 'Refused',
        fault: {
          code: 'vault-path-relative',
          problem: 'NOTES_VAULT is absolute/vault, a relative path',
          fix: 'set it to an absolute path or one starting with ~/',
        },
      })
    })
  })

  describe('Scenario: The sync writes every copy that differs', () => {
    it('writes both copies and answers each, in the order of the configuration', () => {
      using repository = createScratchRepositoryFixture()

      repository.writeNote(CODE_ARCHITECTURE_NOTE, CODE_ARCHITECTURE_NOTE_TEXT)
      repository.writeNote(NAMING_NOTE, NAMING_NOTE_TEXT)

      expect({
        answer: sync(repository),
        copies: [repository.read(CODE_ARCHITECTURE_COPY), repository.read(NAMING_COPY)],
      }).toEqual({
        answer: {
          _tag: 'Done',
          value: {
            written: [
              { copy: CODE_ARCHITECTURE_COPY, note: CODE_ARCHITECTURE_NOTE },
              { copy: NAMING_COPY, note: NAMING_NOTE },
            ],
          },
          text: [
            `wrote ${CODE_ARCHITECTURE_COPY} from ${CODE_ARCHITECTURE_NOTE}`,
            `wrote ${NAMING_COPY} from ${NAMING_NOTE}`,
          ],
        },
        copies: [CODE_ARCHITECTURE_RULE, NAMING_RULE],
      })
    })
  })

  describe("Scenario: The sync gives each converter the repository's copies", () => {
    it('writes a page whose link to another copy is relative to the page', () => {
      using repository = createScratchRepositoryFixture()

      repository.writeNote(
        CACHING_NOTE,
        createNoteFixture({ body: 'See [[20261103131500-code-architecture]].\n' }),
      )
      repository.writeNote(CODE_ARCHITECTURE_NOTE, CODE_ARCHITECTURE_NOTE_TEXT)

      const answer = sync(
        repository,
        createNoteCopiesConfigurationFixture({
          copies: [
            { note: CACHING_NOTE, copy: 'docs/caching.md', converter: convertToRepositoryPage },
            {
              note: CODE_ARCHITECTURE_NOTE,
              copy: 'docs/architecture/code-architecture.md',
              converter: convertToRepositoryPage,
            },
          ],
        }),
      )

      expect({ tag: answer._tag, page: repository.read('docs/caching.md') }).toEqual({
        tag: 'Done',
        page: 'See [20261103131500-code-architecture](architecture/code-architecture.md).\n',
      })
    })
  })
})
