import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { runCheck } from '#/slices/check-copies/check-copies'
import { convertToClaudeCodeRule } from '#/slices/convert-note-to-claude-code-rule/convert-note-to-claude-code-rule'
import { createNoteCopiesConfigurationFixture } from '#/test/note-copies-configuration.fixture'
import {
  LINKED_COPY,
  LINKED_NOTE,
  LINKED_NOTE_TEXT,
  LINKED_RULE,
  PATH_ITEM,
  SAMPLE_COPY,
  SAMPLE_NOTE,
  SECOND_COPY,
  SECOND_NOTE,
  SECOND_NOTE_TEXT,
  SECOND_RULE,
  createNoteFixture,
} from '#/test/note.fixture'
import type { ScratchRepository } from '#/test/scratch-repository.fixture'
import { createScratchRepositoryFixture } from '#/test/scratch-repository.fixture'

const DRIFT_FIX = 'edit the vault note, never this copy, then run pnpm exec note-copies copy sync'

// What the check answers when a copy is at fault: a failure per copy, each naming the configuration.
const createNotCurrentAnswer = (failure: {
  readonly rule: string
  readonly path: string
  readonly problem: string
  readonly fix?: string
}) => ({
  _tag: 'Refused',
  fault: {
    code: 'copies-not-current',
    problem: 'copies that are not what their vault notes give: 1',
    fix: 'do the fix of each failure, or what its see says',
    failures: [{ ...failure, see: 'note-copies.config.ts' }],
  },
})

const writeNotes = (repository: ScratchRepository, vault = 'home/Dropbox/notes'): void => {
  repository.write(`${vault}/${LINKED_NOTE}`, LINKED_NOTE_TEXT)
  repository.write(`${vault}/${SECOND_NOTE}`, SECOND_NOTE_TEXT)
}

const writeCopiesInSync = (repository: ScratchRepository): void => {
  repository.write(LINKED_COPY, LINKED_RULE)
  repository.write(SECOND_COPY, SECOND_RULE)
}

const check = (
  repository: ScratchRepository,
  environment = repository.createEnvironment(),
  configuration = createNoteCopiesConfigurationFixture(),
) => runCheck({ root: repository.root, environment, configuration })

describe('note-copies/note-copies/check-copies', () => {
  describe('Scenario: Copies equal to what their notes give pass', () => {
    it('answers the copies it checked when every copy is what its note gives', () => {
      using repository = createScratchRepositoryFixture()

      writeNotes(repository)
      writeCopiesInSync(repository)

      expect(check(repository)).toEqual({
        _tag: 'Done',
        value: { checked: [LINKED_COPY, SECOND_COPY] },
        text: [`checked ${LINKED_COPY}`, `checked ${SECOND_COPY}`],
      })
    })
  })

  describe('Scenario: A copy whose body differs is refused at its first differing line', () => {
    it('names the first line that differs and the body', () => {
      using repository = createScratchRepositoryFixture()

      writeNotes(repository)
      writeCopiesInSync(repository)
      repository.write(LINKED_COPY, LINKED_RULE.replace('A sentence.', 'Another sentence.'))

      expect(check(repository)).toEqual(
        createNotCurrentAnswer({
          rule: 'copy-differs',
          path: LINKED_COPY,
          problem: `differs from line 8, in its body, from what the vault note ${LINKED_NOTE} gives`,
          fix: DRIFT_FIX,
        }),
      )
    })
  })

  describe('Scenario: A copy whose frontmatter differs is refused', () => {
    it('names line 1 and the frontmatter', () => {
      using repository = createScratchRepositoryFixture()

      writeNotes(repository)
      writeCopiesInSync(repository)
      repository.write(SECOND_COPY, `---\npaths:\n${PATH_ITEM}\n---\n${SECOND_RULE}`)

      expect(check(repository)).toEqual(
        createNotCurrentAnswer({
          rule: 'copy-differs',
          path: SECOND_COPY,
          problem: `differs from line 1, in its frontmatter, from what the vault note ${SECOND_NOTE} gives`,
          fix: DRIFT_FIX,
        }),
      )
    })
  })

  describe('Scenario: A copy whose frontmatter and body differ is refused once', () => {
    it('names both parts in one failure', () => {
      using repository = createScratchRepositoryFixture()

      writeNotes(repository)
      writeCopiesInSync(repository)
      repository.write(LINKED_COPY, '# Sample Note\n\nA sentence.\n')

      expect(check(repository)).toEqual(
        createNotCurrentAnswer({
          rule: 'copy-differs',
          path: LINKED_COPY,
          problem: `differs from line 1, in its frontmatter and its body, from what the vault note ${LINKED_NOTE} gives`,
          fix: DRIFT_FIX,
        }),
      )
    })
  })

  describe('Scenario: A missing copy is refused', () => {
    it('gives the sync command as the fix', () => {
      using repository = createScratchRepositoryFixture()

      writeNotes(repository)
      repository.write(LINKED_COPY, LINKED_RULE)

      expect(check(repository)).toEqual(
        createNotCurrentAnswer({
          rule: 'copy-missing',
          path: SECOND_COPY,
          problem: `is missing, where the vault note ${SECOND_NOTE} gives it`,
          fix: 'run pnpm exec note-copies copy sync',
        }),
      )
    })
  })

  describe("Scenario: The failures name the configuration's sync command", () => {
    it('names the sync command the configuration gives', () => {
      using repository = createScratchRepositoryFixture()

      writeNotes(repository)
      repository.write(LINKED_COPY, LINKED_RULE)

      expect(
        check(
          repository,
          repository.createEnvironment(),
          createNoteCopiesConfigurationFixture({ syncCommand: 'pnpm my-sync' }),
        ),
      ).toEqual(
        createNotCurrentAnswer({
          rule: 'copy-missing',
          path: SECOND_COPY,
          problem: `is missing, where the vault note ${SECOND_NOTE} gives it`,
          fix: 'run pnpm my-sync',
        }),
      )
    })
  })

  describe('Scenario: A missing note is refused', () => {
    it('names the missing note by its path in the vault', () => {
      using repository = createScratchRepositoryFixture()

      repository.writeNote(LINKED_NOTE, LINKED_NOTE_TEXT)
      writeCopiesInSync(repository)

      expect(check(repository)).toEqual(
        createNotCurrentAnswer({
          rule: 'note-missing',
          path: SECOND_COPY,
          problem: `its vault note ${join(repository.vault, SECOND_NOTE)} is missing`,
        }),
      )
    })
  })

  describe('Scenario: A note its converter refuses is refused', () => {
    it("gives the converter's reason and its fix", () => {
      using repository = createScratchRepositoryFixture()

      writeNotes(repository)
      writeCopiesInSync(repository)
      repository.writeNote(LINKED_NOTE, '---\ntags: [x]\n# Sample Note\n')

      expect(check(repository)).toEqual(
        createNotCurrentAnswer({
          rule: 'note-refused',
          path: LINKED_COPY,
          problem: `its vault note ${join(repository.vault, LINKED_NOTE)} opens a frontmatter that never closes`,
          fix: 'end it with a line holding only ---',
        }),
      )
    })
  })

  describe('Scenario: Every copy at fault is named', () => {
    it('gives one failure per copy, a missing note and a copy that differs together', () => {
      using repository = createScratchRepositoryFixture()

      repository.writeNote(LINKED_NOTE, LINKED_NOTE_TEXT)
      writeCopiesInSync(repository)
      repository.write(LINKED_COPY, 'drifted\n')

      expect(check(repository)).toMatchObject({
        fault: {
          problem: 'copies that are not what their vault notes give: 2',
          failures: [
            { rule: 'note-missing', path: SECOND_COPY },
            { rule: 'copy-differs', path: LINKED_COPY },
          ],
        },
      })
    })
  })

  describe('Scenario: Without NOTES_VAULT the vault is ~/Dropbox/notes', () => {
    it('reads the notes under HOME/Dropbox/notes', () => {
      using repository = createScratchRepositoryFixture()

      writeNotes(repository, 'home/Dropbox/notes')
      writeCopiesInSync(repository)

      expect(check(repository)).toEqual({
        _tag: 'Done',
        value: { checked: [LINKED_COPY, SECOND_COPY] },
        text: [`checked ${LINKED_COPY}`, `checked ${SECOND_COPY}`],
      })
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
        _tag: 'Done',
        value: { checked: [LINKED_COPY, SECOND_COPY] },
        text: [`checked ${LINKED_COPY}`, `checked ${SECOND_COPY}`],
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
      ).toEqual({
        _tag: 'Done',
        value: { checked: [LINKED_COPY, SECOND_COPY] },
        text: [`checked ${LINKED_COPY}`, `checked ${SECOND_COPY}`],
      })
    })
  })

  describe('Scenario: A relative NOTES_VAULT is refused', () => {
    it('refuses a relative NOTES_VAULT', () => {
      using repository = createScratchRepositoryFixture()

      expect(
        check(repository, repository.createEnvironment({ NOTES_VAULT: 'absolute/vault' })),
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

  describe('Scenario: A missing vault is refused with its own code', () => {
    it('says how to point at the vault or skip', () => {
      using repository = createScratchRepositoryFixture()

      writeCopiesInSync(repository)

      expect(check(repository)).toEqual({
        _tag: 'Refused',
        fault: {
          code: 'vault-missing',
          problem: `the notes vault ${repository.vault} is missing, so no copy can be checked against it`,
          fix: "set NOTES_VAULT to the vault's folder (default ~/Dropbox/notes), or set ALLOW_MISSING_NOTES_VAULT=1 to skip this check on a machine without the vault",
        },
      })
    })
  })

  describe('Scenario: A missing vault is skipped when ALLOW_MISSING_NOTES_VAULT is 1', () => {
    it('answers that it checked nothing, and why', () => {
      using repository = createScratchRepositoryFixture()

      writeCopiesInSync(repository)

      expect(
        check(repository, repository.createEnvironment({ ALLOW_MISSING_NOTES_VAULT: '1' })),
      ).toEqual({
        _tag: 'Done',
        value: {
          checked: [],
          skipped: `the notes vault ${repository.vault} is missing and ALLOW_MISSING_NOTES_VAULT=1, so no copy was checked against it`,
        },
        text: [
          `skipped: the notes vault ${repository.vault} is missing and ALLOW_MISSING_NOTES_VAULT=1, so no copy was checked against it`,
        ],
      })
    })
  })

  describe('Scenario: Any other value of ALLOW_MISSING_NOTES_VAULT leaves a missing vault refused', () => {
    it('refuses when ALLOW_MISSING_NOTES_VAULT is true', () => {
      using repository = createScratchRepositoryFixture()

      writeCopiesInSync(repository)

      expect(
        check(repository, repository.createEnvironment({ ALLOW_MISSING_NOTES_VAULT: 'true' })),
      ).toMatchObject({ _tag: 'Refused', fault: { code: 'vault-missing' } })
    })
  })

  describe('Scenario: ALLOW_MISSING_NOTES_VAULT never hides a drift when the vault is there', () => {
    it('refuses a drifted copy whatever ALLOW_MISSING_NOTES_VAULT says', () => {
      using repository = createScratchRepositoryFixture()

      writeNotes(repository)
      writeCopiesInSync(repository)
      repository.write(SECOND_COPY, 'drifted\n')

      expect(
        check(repository, repository.createEnvironment({ ALLOW_MISSING_NOTES_VAULT: '1' })),
      ).toMatchObject({ _tag: 'Refused', fault: { code: 'copies-not-current' } })
    })
  })

  describe('Scenario: A copy that lacks the line break closing its frontmatter is refused', () => {
    it('names the closing line of the frontmatter and the frontmatter', () => {
      using repository = createScratchRepositoryFixture()

      repository.writeNote(
        SAMPLE_NOTE,
        createNoteFixture({ frontmatter: ['claude-code-paths:', PATH_ITEM], body: '' }),
      )
      repository.write(SAMPLE_COPY, `---\npaths:\n${PATH_ITEM}\n---`)

      expect(
        check(
          repository,
          repository.createEnvironment(),
          createNoteCopiesConfigurationFixture({
            copies: [{ note: SAMPLE_NOTE, copy: SAMPLE_COPY, converter: convertToClaudeCodeRule }],
          }),
        ),
      ).toEqual(
        createNotCurrentAnswer({
          rule: 'copy-differs',
          path: SAMPLE_COPY,
          problem: `differs from line 4, in its frontmatter, from what the vault note ${SAMPLE_NOTE} gives`,
          fix: DRIFT_FIX,
        }),
      )
    })
  })
})
