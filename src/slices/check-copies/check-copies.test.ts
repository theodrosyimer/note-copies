import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { runCheck } from '#/slices/check-copies/check-copies'
import { convertToClaudeCodeRule } from '#/slices/convert-note-to-claude-code-rule/convert-note-to-claude-code-rule'
import { createNoteCopiesConfigurationFixture } from '#/test/note-copies-configuration.fixture'
import {
  CACHING_COPY,
  CACHING_NOTE,
  CODE_ARCHITECTURE_COPY,
  CODE_ARCHITECTURE_NOTE,
  CODE_ARCHITECTURE_NOTE_TEXT,
  CODE_ARCHITECTURE_RULE,
  NAMING_COPY,
  NAMING_NOTE,
  NAMING_NOTE_TEXT,
  NAMING_RULE,
  PATH_ITEM,
  createNoteFixture,
} from '#/test/note.fixture'
import type { ScratchRepository } from '#/test/scratch-repository.fixture'
import { createScratchRepositoryFixture } from '#/test/scratch-repository.fixture'

const DRIFT_ADVICE = 'edit the vault note, never this copy, then run pnpm exec note-copies sync'

const writeNotes = (repository: ScratchRepository, vault = 'home/Dropbox/notes'): void => {
  repository.write(`${vault}/${CODE_ARCHITECTURE_NOTE}`, CODE_ARCHITECTURE_NOTE_TEXT)
  repository.write(`${vault}/${NAMING_NOTE}`, NAMING_NOTE_TEXT)
}

const writeCopiesInSync = (repository: ScratchRepository): void => {
  repository.write(CODE_ARCHITECTURE_COPY, CODE_ARCHITECTURE_RULE)
  repository.write(NAMING_COPY, NAMING_RULE)
}

const check = (
  repository: ScratchRepository,
  environment = repository.createEnvironment(),
  configuration = createNoteCopiesConfigurationFixture(),
) => runCheck({ root: repository.root, environment, configuration })

describe('note-copies/note-copies/check-copies', () => {
  describe('Scenario: Copies equal to what their notes give pass', () => {
    it('prints nothing and exits 0 when every copy is what its note gives', () => {
      using repository = createScratchRepositoryFixture()

      writeNotes(repository)
      writeCopiesInSync(repository)

      expect(check(repository)).toEqual({ output: '', exit: 0 })
    })
  })

  describe('Scenario: A copy whose body differs is refused at its first differing line', () => {
    it('names the first line that differs and the body, and exits 1', () => {
      using repository = createScratchRepositoryFixture()

      writeNotes(repository)
      writeCopiesInSync(repository)
      repository.write(
        CODE_ARCHITECTURE_COPY,
        CODE_ARCHITECTURE_RULE.replace('has its own file', 'shares a file'),
      )

      expect(check(repository)).toEqual({
        output: `${CODE_ARCHITECTURE_COPY}:8: differs in its body from what the vault note ${CODE_ARCHITECTURE_NOTE} gives: ${DRIFT_ADVICE}\n`,
        exit: 1,
      })
    })
  })

  describe('Scenario: A copy whose frontmatter differs is refused', () => {
    it('names line 1 and the frontmatter, and exits 1', () => {
      using repository = createScratchRepositoryFixture()

      writeNotes(repository)
      writeCopiesInSync(repository)
      repository.write(NAMING_COPY, `---\npaths:\n${PATH_ITEM}\n---\n${NAMING_RULE}`)

      expect(check(repository)).toEqual({
        output: `${NAMING_COPY}:1: differs in its frontmatter from what the vault note ${NAMING_NOTE} gives: ${DRIFT_ADVICE}\n`,
        exit: 1,
      })
    })
  })

  describe('Scenario: A copy whose frontmatter and body differ is refused once', () => {
    it('names both parts in one fault, and exits 1', () => {
      using repository = createScratchRepositoryFixture()

      writeNotes(repository)
      writeCopiesInSync(repository)
      repository.write(
        CODE_ARCHITECTURE_COPY,
        '# Code Architecture\n\nEvery function has its own file.\n',
      )

      expect(check(repository)).toEqual({
        output: `${CODE_ARCHITECTURE_COPY}:1: differs in its frontmatter and its body from what the vault note ${CODE_ARCHITECTURE_NOTE} gives: ${DRIFT_ADVICE}\n`,
        exit: 1,
      })
    })
  })

  describe('Scenario: A missing copy is refused', () => {
    it('names the sync command as the way out, and exits 1', () => {
      using repository = createScratchRepositoryFixture()

      writeNotes(repository)
      repository.write(CODE_ARCHITECTURE_COPY, CODE_ARCHITECTURE_RULE)

      expect(check(repository)).toEqual({
        output: `${NAMING_COPY}:0: is missing: run pnpm exec note-copies sync to write it from the vault note ${NAMING_NOTE}\n`,
        exit: 1,
      })
    })
  })

  describe("Scenario: The faults name the configuration's sync command", () => {
    it('names the sync command the configuration gives', () => {
      using repository = createScratchRepositoryFixture()

      writeNotes(repository)
      repository.write(CODE_ARCHITECTURE_COPY, CODE_ARCHITECTURE_RULE)

      expect(
        check(
          repository,
          repository.createEnvironment(),
          createNoteCopiesConfigurationFixture({ syncCommand: 'pnpm sync:vault-copies' }),
        ),
      ).toEqual({
        output: `${NAMING_COPY}:0: is missing: run pnpm sync:vault-copies to write it from the vault note ${NAMING_NOTE}\n`,
        exit: 1,
      })
    })
  })

  describe('Scenario: A missing note is refused', () => {
    it('names the missing note by its path in the vault, and exits 1', () => {
      using repository = createScratchRepositoryFixture()

      repository.writeNote(CODE_ARCHITECTURE_NOTE, CODE_ARCHITECTURE_NOTE_TEXT)
      writeCopiesInSync(repository)

      expect(check(repository)).toEqual({
        output: `${NAMING_COPY}:0: its vault note ${join(repository.vault, NAMING_NOTE)} is missing: restore the note, or change the copies in note-copies.config.ts\n`,
        exit: 1,
      })
    })
  })

  describe('Scenario: A note its converter refuses is refused', () => {
    it("gives the converter's reason, and exits 1", () => {
      using repository = createScratchRepositoryFixture()

      writeNotes(repository)
      writeCopiesInSync(repository)
      repository.writeNote(CODE_ARCHITECTURE_NOTE, '---\ntags: [x]\n# Code Architecture\n')

      expect(check(repository)).toEqual({
        output: `${CODE_ARCHITECTURE_COPY}:0: its vault note ${join(repository.vault, CODE_ARCHITECTURE_NOTE)} opens a frontmatter that never closes: end it with a line holding only ---\n`,
        exit: 1,
      })
    })
  })

  describe('Scenario: The faults follow the order of the configuration', () => {
    it('prints the faults in the order the configuration lists their copies', () => {
      using repository = createScratchRepositoryFixture()

      repository.writeNote(CODE_ARCHITECTURE_NOTE, CODE_ARCHITECTURE_NOTE_TEXT)
      writeCopiesInSync(repository)
      repository.write(
        CODE_ARCHITECTURE_COPY,
        CODE_ARCHITECTURE_RULE.replace('has its own file', 'shares a file'),
      )

      expect(check(repository)).toEqual({
        output: [
          `${CODE_ARCHITECTURE_COPY}:8: differs in its body from what the vault note ${CODE_ARCHITECTURE_NOTE} gives: ${DRIFT_ADVICE}`,
          `${NAMING_COPY}:0: its vault note ${join(repository.vault, NAMING_NOTE)} is missing: restore the note, or change the copies in note-copies.config.ts`,
          '',
        ].join('\n'),
        exit: 1,
      })
    })
  })

  describe('Scenario: Without NOTES_VAULT the vault is ~/Dropbox/notes', () => {
    it('reads the notes under HOME/Dropbox/notes', () => {
      using repository = createScratchRepositoryFixture()

      writeNotes(repository, 'home/Dropbox/notes')
      writeCopiesInSync(repository)

      expect(check(repository)).toEqual({ output: '', exit: 0 })
    })
  })

  describe('Scenario: A NOTES_VAULT starting with ~/ is read from HOME', () => {
    it('resolves ~/ against HOME', () => {
      using repository = createScratchRepositoryFixture()

      writeNotes(repository, 'home/elsewhere')
      writeCopiesInSync(repository)

      expect(
        check(repository, repository.createEnvironment({ NOTES_VAULT: '~/elsewhere' })),
      ).toEqual({
        output: '',
        exit: 0,
      })
    })
  })

  describe('Scenario: An absolute NOTES_VAULT names the vault', () => {
    it('reads the notes under the absolute folder', () => {
      using repository = createScratchRepositoryFixture()

      writeNotes(repository, 'absolute/vault')
      writeCopiesInSync(repository)

      expect(
        check(
          repository,
          repository.createEnvironment({ NOTES_VAULT: join(repository.root, 'absolute/vault') }),
        ),
      ).toEqual({ output: '', exit: 0 })
    })
  })

  describe('Scenario: A relative NOTES_VAULT is refused', () => {
    it('refuses a relative NOTES_VAULT and exits 1', () => {
      using repository = createScratchRepositoryFixture()

      expect(
        check(repository, repository.createEnvironment({ NOTES_VAULT: 'absolute/vault' })),
      ).toEqual({
        output:
          'NOTES_VAULT is absolute/vault, a relative path: set it to an absolute path or one starting with ~/\n',
        exit: 1,
      })
    })
  })

  describe('Scenario: A missing vault is refused with its own exit status', () => {
    it('says how to point at the vault or skip, and exits 3', () => {
      using repository = createScratchRepositoryFixture()

      writeCopiesInSync(repository)

      expect(check(repository)).toEqual({
        output: `the notes vault ${repository.vault} is missing, so the note copies cannot be checked against it: set NOTES_VAULT to the vault's folder (default ~/Dropbox/notes), or set ALLOW_MISSING_NOTES_VAULT=1 to skip this check on a machine without the vault\n`,
        exit: 3,
      })
    })
  })

  describe('Scenario: A missing vault is skipped when ALLOW_MISSING_NOTES_VAULT is 1', () => {
    it('says it skipped, and exits 0', () => {
      using repository = createScratchRepositoryFixture()

      writeCopiesInSync(repository)

      expect(
        check(repository, repository.createEnvironment({ ALLOW_MISSING_NOTES_VAULT: '1' })),
      ).toEqual({
        output: `skipped: the notes vault ${repository.vault} is missing and ALLOW_MISSING_NOTES_VAULT=1, so the note copies were not checked against it\n`,
        exit: 0,
      })
    })
  })

  describe('Scenario: Any other value of ALLOW_MISSING_NOTES_VAULT leaves a missing vault refused', () => {
    it('exits 3 when ALLOW_MISSING_NOTES_VAULT is true', () => {
      using repository = createScratchRepositoryFixture()

      writeCopiesInSync(repository)

      expect(
        check(repository, repository.createEnvironment({ ALLOW_MISSING_NOTES_VAULT: 'true' })).exit,
      ).toBe(3)
    })
  })

  describe('Scenario: ALLOW_MISSING_NOTES_VAULT never hides a drift when the vault is there', () => {
    it('exits 1 on a drifted copy whatever ALLOW_MISSING_NOTES_VAULT says', () => {
      using repository = createScratchRepositoryFixture()

      writeNotes(repository)
      writeCopiesInSync(repository)
      repository.write(NAMING_COPY, 'drifted\n')

      expect(
        check(repository, repository.createEnvironment({ ALLOW_MISSING_NOTES_VAULT: '1' })).exit,
      ).toBe(1)
    })
  })

  describe('Scenario: A copy that lacks the line break closing its frontmatter is refused', () => {
    it('names the closing line of the frontmatter and the frontmatter, and exits 1', () => {
      using repository = createScratchRepositoryFixture()

      repository.writeNote(
        CACHING_NOTE,
        createNoteFixture({ frontmatter: ['claude-code-paths:', PATH_ITEM], body: '' }),
      )
      repository.write(CACHING_COPY, `---\npaths:\n${PATH_ITEM}\n---`)

      expect(
        check(
          repository,
          repository.createEnvironment(),
          createNoteCopiesConfigurationFixture({
            copies: [
              { note: CACHING_NOTE, copy: CACHING_COPY, converter: convertToClaudeCodeRule },
            ],
          }),
        ),
      ).toEqual({
        output: `${CACHING_COPY}:4: differs in its frontmatter from what the vault note ${CACHING_NOTE} gives: ${DRIFT_ADVICE}\n`,
        exit: 1,
      })
    })
  })
})
