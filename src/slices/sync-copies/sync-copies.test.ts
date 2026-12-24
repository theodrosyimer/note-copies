import { existsSync } from 'node:fs'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { convertToClaudeCodeRule } from '#/slices/convert-note-to-claude-code-rule/convert-note-to-claude-code-rule'
import { convertToRepositoryPage } from '#/slices/convert-note-to-repository-page/convert-note-to-repository-page'
import { runSync } from '#/slices/sync-copies/sync-copies'
import { createNoteCopiesConfigurationFixture } from '#/test/note-copies-configuration.fixture'
import {
  DEEP_COPY,
  DEEP_NOTE,
  LINKED_COPY,
  LINKED_NOTE,
  LINKED_NOTE_TEXT,
  LINKED_RULE,
  SAMPLE_COPY,
  SAMPLE_NOTE,
  SAMPLE_NOTE_TEXT,
  SAMPLE_RULE,
  SECOND_COPY,
  SECOND_NOTE,
  SECOND_NOTE_TEXT,
  SECOND_RULE,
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

      repository.writeNote(SAMPLE_NOTE, SAMPLE_NOTE_TEXT)

      const answer = sync(repository, createOneCopyConfiguration(SAMPLE_NOTE, SAMPLE_COPY))

      expect({ answer, copy: repository.read(SAMPLE_COPY) }).toEqual({
        answer: {
          _tag: 'Done',
          value: { written: [{ copy: SAMPLE_COPY, note: SAMPLE_NOTE }] },
          text: [`wrote ${SAMPLE_COPY} from ${SAMPLE_NOTE}`],
        },
        copy: SAMPLE_RULE,
      })
    })
  })

  describe('Scenario: The sync rewrites a copy that differs', () => {
    it('rewrites the copy from its note and answers it', () => {
      using repository = createScratchRepositoryFixture()

      repository.writeNote(LINKED_NOTE, LINKED_NOTE_TEXT)
      repository.write(LINKED_COPY, 'stale\n')

      const answer = sync(repository, createOneCopyConfiguration(LINKED_NOTE, LINKED_COPY))

      expect({ answer, copy: repository.read(LINKED_COPY) }).toEqual({
        answer: {
          _tag: 'Done',
          value: { written: [{ copy: LINKED_COPY, note: LINKED_NOTE }] },
          text: [`wrote ${LINKED_COPY} from ${LINKED_NOTE}`],
        },
        copy: LINKED_RULE,
      })
    })
  })

  describe('Scenario: The sync writes a copy into folders that do not exist yet', () => {
    it('creates the folders of the copy and writes it', () => {
      using repository = createScratchRepositoryFixture()

      repository.writeNote(DEEP_NOTE, createNoteFixture({ body: '\n# Running tests\n' }))

      const answer = sync(repository, createOneCopyConfiguration(DEEP_NOTE, DEEP_COPY))

      expect({ answer, copy: repository.read(DEEP_COPY) }).toEqual({
        answer: {
          _tag: 'Done',
          value: { written: [{ copy: DEEP_COPY, note: DEEP_NOTE }] },
          text: [`wrote ${DEEP_COPY} from ${DEEP_NOTE}`],
        },
        copy: '# Running tests\n',
      })
    })
  })

  describe('Scenario: A second sync writes nothing', () => {
    it('answers that it wrote nothing and leaves every copy as it was', () => {
      using repository = createScratchRepositoryFixture()

      repository.writeNote(LINKED_NOTE, LINKED_NOTE_TEXT)
      repository.writeNote(SECOND_NOTE, SECOND_NOTE_TEXT)
      sync(repository)

      expect({
        answer: sync(repository),
        copies: [repository.read(LINKED_COPY), repository.read(SECOND_COPY)],
      }).toEqual({
        answer: {
          _tag: 'Done',
          value: { written: [] },
          text: ['wrote nothing: every copy is what its note gives'],
        },
        copies: [LINKED_RULE, SECOND_RULE],
      })
    })
  })

  describe('Scenario: The sync writes nothing while a note is missing', () => {
    it('names the missing note and leaves the other copy as it was', () => {
      using repository = createScratchRepositoryFixture()

      repository.writeNote(LINKED_NOTE, LINKED_NOTE_TEXT)
      repository.write(LINKED_COPY, 'stale\n')

      expect({ answer: sync(repository), copy: repository.read(LINKED_COPY) }).toEqual({
        answer: {
          _tag: 'Refused',
          fault: {
            code: 'notes-unusable',
            problem: 'vault notes that give no copy: 1, so nothing was written',
            fix: 'do the fix of each failure, or what its see says',
            failures: [
              {
                rule: 'note-missing',
                path: SECOND_COPY,
                problem: `its vault note ${join(repository.vault, SECOND_NOTE)} is missing`,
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

      repository.writeNote(LINKED_NOTE, LINKED_NOTE_TEXT)
      repository.writeNote(
        SECOND_NOTE,
        createNoteFixture({ frontmatter: ['claude-code-paths:', 'lang: en'], body: '' }),
      )

      expect({
        answer: sync(repository),
        written: [LINKED_COPY, SECOND_COPY].filter((copy) =>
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
                path: SECOND_COPY,
                problem: `its vault note ${join(repository.vault, SECOND_NOTE)} lists claude-code-paths with no path`,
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

      repository.writeNote(LINKED_NOTE, LINKED_NOTE_TEXT)
      repository.writeNote(SECOND_NOTE, SECOND_NOTE_TEXT)

      expect({
        answer: sync(repository),
        copies: [repository.read(LINKED_COPY), repository.read(SECOND_COPY)],
      }).toEqual({
        answer: {
          _tag: 'Done',
          value: {
            written: [
              { copy: LINKED_COPY, note: LINKED_NOTE },
              { copy: SECOND_COPY, note: SECOND_NOTE },
            ],
          },
          text: [
            `wrote ${LINKED_COPY} from ${LINKED_NOTE}`,
            `wrote ${SECOND_COPY} from ${SECOND_NOTE}`,
          ],
        },
        copies: [LINKED_RULE, SECOND_RULE],
      })
    })
  })

  describe("Scenario: The sync gives each converter the repository's copies", () => {
    it('writes a page whose link to another copy is relative to the page', () => {
      using repository = createScratchRepositoryFixture()

      repository.writeNote(
        SAMPLE_NOTE,
        createNoteFixture({ body: 'See [[20260101000001-linked-note]].\n' }),
      )
      repository.writeNote(LINKED_NOTE, LINKED_NOTE_TEXT)

      const answer = sync(
        repository,
        createNoteCopiesConfigurationFixture({
          copies: [
            { note: SAMPLE_NOTE, copy: 'docs/sample.md', converter: convertToRepositoryPage },
            {
              note: LINKED_NOTE,
              copy: 'docs/architecture/linked.md',
              converter: convertToRepositoryPage,
            },
          ],
        }),
      )

      expect({ tag: answer._tag, page: repository.read('docs/sample.md') }).toEqual({
        tag: 'Done',
        page: 'See [20260101000001-linked-note](architecture/linked.md).\n',
      })
    })
  })
})
