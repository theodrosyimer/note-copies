import { describe, expect, it } from 'vitest'

import { CONFIGURATION_FILE } from '#/shared/note-copies-configuration.schema'
import { createConfigurationFileFixture } from '#/slices/read-configuration/note-copies-configuration-file.fixture'
import { readConfiguration } from '#/slices/read-configuration/read-configuration'
import { createConverterContextFixture } from '#/test/converter-context.fixture'
import {
  CACHING_COPY,
  CACHING_NOTE,
  CODE_ARCHITECTURE_COPY,
  CODE_ARCHITECTURE_NOTE,
} from '#/test/note.fixture'
import { createScratchRepositoryFixture } from '#/test/scratch-repository.fixture'

const ONE_COPY = [{ note: CACHING_NOTE, copy: CACHING_COPY }]

describe('note-copies/note-copies/read-configuration', () => {
  describe('Scenario: The copies are read in the order the configuration lists them', () => {
    it('reads each copy with its note and its converter, in the order the file lists them', async () => {
      using repository = createScratchRepositoryFixture()

      repository.write(
        CONFIGURATION_FILE,
        createConfigurationFileFixture({
          copies: [
            { note: CODE_ARCHITECTURE_NOTE, copy: CODE_ARCHITECTURE_COPY },
            { note: CACHING_NOTE, copy: CACHING_COPY },
          ],
        }),
      )

      const read = await readConfiguration(repository.root)

      if (read._tag !== 'ConfigurationRead') throw new Error(`refused: ${read.problem}`)
      expect(
        read.configuration.copies.map(({ note, copy, converter }) => ({
          note,
          copy,
          converted: converter('note', createConverterContextFixture()),
        })),
      ).toEqual([
        {
          note: CODE_ARCHITECTURE_NOTE,
          copy: CODE_ARCHITECTURE_COPY,
          converted: { _tag: 'NoteConverted', frontmatter: '', body: 'NOTE' },
        },
        {
          note: CACHING_NOTE,
          copy: CACHING_COPY,
          converted: { _tag: 'NoteConverted', frontmatter: '', body: 'NOTE' },
        },
      ])
    })
  })

  describe("Scenario: A configuration without a sync command names the package's own", () => {
    it('names pnpm exec note-copies copy sync when the file gives no sync command', async () => {
      using repository = createScratchRepositoryFixture()

      repository.write(CONFIGURATION_FILE, createConfigurationFileFixture({ copies: ONE_COPY }))

      expect(await readConfiguration(repository.root)).toMatchObject({
        _tag: 'ConfigurationRead',
        configuration: { syncCommand: 'pnpm exec note-copies copy sync' },
      })
    })
  })

  describe("Scenario: A configuration's sync command is read", () => {
    it('reads the sync command the file gives', async () => {
      using repository = createScratchRepositoryFixture()

      repository.write(
        CONFIGURATION_FILE,
        createConfigurationFileFixture({ copies: ONE_COPY, syncCommand: 'pnpm sync:vault-copies' }),
      )

      expect(await readConfiguration(repository.root)).toMatchObject({
        _tag: 'ConfigurationRead',
        configuration: { syncCommand: 'pnpm sync:vault-copies' },
      })
    })
  })

  describe('Scenario: A missing configuration is refused', () => {
    it('refuses a repository whose root holds no note-copies.config.ts', async () => {
      using repository = createScratchRepositoryFixture()

      expect(await readConfiguration(repository.root)).toEqual({
        _tag: 'ConfigurationRefused',
        problem: "note-copies.config.ts is missing from the repository's root",
        fix: 'write it there, its default export defineNoteCopies({ copies: [...] })',
      })
    })
  })

  describe('Scenario: A configuration that cannot be loaded is refused', () => {
    it('refuses a configuration whose import throws, with the error it throws', async () => {
      using repository = createScratchRepositoryFixture()

      repository.write(CONFIGURATION_FILE, 'export default {{{\n')

      const read = await readConfiguration(repository.root)

      expect(read).toMatchObject({ _tag: 'ConfigurationRefused' })
      expect(read._tag === 'ConfigurationRefused' && read.problem).toMatch(
        /^note-copies\.config\.ts cannot be loaded: \S/,
      )
    })
  })

  describe('Scenario: A configuration without copies is refused', () => {
    it('refuses a configuration with no copies, naming copies', async () => {
      using repository = createScratchRepositoryFixture()

      repository.write(CONFIGURATION_FILE, 'export default {}\n')

      const read = await readConfiguration(repository.root)

      expect(read._tag === 'ConfigurationRefused' && read.problem).toMatch(
        /^note-copies\.config\.ts is invalid: copies: \S/,
      )
    })
  })

  describe('Scenario: A configuration with no copy is refused', () => {
    it('refuses an empty list of copies', async () => {
      using repository = createScratchRepositoryFixture()

      repository.write(CONFIGURATION_FILE, createConfigurationFileFixture({ copies: [] }))

      expect(await readConfiguration(repository.root)).toEqual({
        _tag: 'ConfigurationRefused',
        problem: 'note-copies.config.ts is invalid: copies: lists no copy, give at least one',
      })
    })
  })

  describe('Scenario: A configuration with a key it does not declare is refused', () => {
    it('refuses a copy with a key the configuration does not declare, naming the key', async () => {
      using repository = createScratchRepositoryFixture()

      repository.write(
        CONFIGURATION_FILE,
        createConfigurationFileFixture({
          copies: [
            { note: CACHING_NOTE, copy: CACHING_COPY, extraKey: "rule: 'rules/caching.md'" },
          ],
        }),
      )

      const read = await readConfiguration(repository.root)

      expect(read._tag === 'ConfigurationRefused' && read.problem).toMatch(
        /^note-copies\.config\.ts is invalid: copies\.0: .*"rule"/,
      )
    })
  })

  describe('Scenario: A copy whose converter is not a function is refused', () => {
    it('refuses a converter that is not a function', async () => {
      using repository = createScratchRepositoryFixture()

      repository.write(
        CONFIGURATION_FILE,
        createConfigurationFileFixture({
          copies: [{ note: CACHING_NOTE, copy: CACHING_COPY, converter: "'claude-code-rule'" }],
        }),
      )

      expect(await readConfiguration(repository.root)).toEqual({
        _tag: 'ConfigurationRefused',
        problem:
          'note-copies.config.ts is invalid: copies.0.converter: is not a converter, give one the package exports, such as convertToClaudeCodeRule',
      })
    })
  })

  describe('Scenario: A copy listed twice is refused', () => {
    it('refuses a copy path two entries list', async () => {
      using repository = createScratchRepositoryFixture()

      repository.write(
        CONFIGURATION_FILE,
        createConfigurationFileFixture({
          copies: [
            { note: CODE_ARCHITECTURE_NOTE, copy: CACHING_COPY },
            { note: CACHING_NOTE, copy: CACHING_COPY },
          ],
        }),
      )

      expect(await readConfiguration(repository.root)).toEqual({
        _tag: 'ConfigurationRefused',
        problem: 'note-copies.config.ts lists the copy rules/caching.md twice',
        fix: 'keep one entry',
      })
    })
  })

  describe('Scenario: A copy that leaves the repository is refused', () => {
    it('refuses a copy path that climbs out of the repository', async () => {
      using repository = createScratchRepositoryFixture()

      repository.write(
        CONFIGURATION_FILE,
        createConfigurationFileFixture({ copies: [{ note: CACHING_NOTE, copy: '../outside.md' }] }),
      )

      expect(await readConfiguration(repository.root)).toEqual({
        _tag: 'ConfigurationRefused',
        problem: 'note-copies.config.ts names the copy ../outside.md outside the repository',
        fix: "give a path from the repository's root",
      })
    })
  })

  describe('Scenario: A copy given as an absolute path is refused', () => {
    it('refuses an absolute copy path', async () => {
      using repository = createScratchRepositoryFixture()

      repository.write(
        CONFIGURATION_FILE,
        createConfigurationFileFixture({
          copies: [{ note: CACHING_NOTE, copy: '/tmp/outside.md' }],
        }),
      )

      expect(await readConfiguration(repository.root)).toEqual({
        _tag: 'ConfigurationRefused',
        problem: 'note-copies.config.ts names the copy /tmp/outside.md outside the repository',
        fix: "give a path from the repository's root",
      })
    })
  })

  describe('Scenario: A note that leaves the vault is refused', () => {
    it('refuses a note path that climbs out of the vault', async () => {
      using repository = createScratchRepositoryFixture()

      repository.write(
        CONFIGURATION_FILE,
        createConfigurationFileFixture({ copies: [{ note: '../outside.md', copy: CACHING_COPY }] }),
      )

      expect(await readConfiguration(repository.root)).toEqual({
        _tag: 'ConfigurationRefused',
        problem: 'note-copies.config.ts names the note ../outside.md outside the vault',
        fix: "give a path from the vault's folder",
      })
    })
  })

  describe('Scenario: A configuration without a default export is refused', () => {
    it("gives the schema's issue, naming no field", async () => {
      using repository = createScratchRepositoryFixture()

      repository.write(CONFIGURATION_FILE, 'export const copies = []\n')

      expect(await readConfiguration(repository.root)).toEqual({
        _tag: 'ConfigurationRefused',
        problem:
          'note-copies.config.ts is invalid: Invalid input: expected object, received undefined',
      })
    })
  })

  describe('Scenario: Every issue of a configuration is named', () => {
    it('names each issue with its field, separated by semicolons', async () => {
      using repository = createScratchRepositoryFixture()

      repository.write(
        CONFIGURATION_FILE,
        "export default { copies: [{ copy: 'rules/caching.md', converter: 'claude-code-rule' }] }\n",
      )

      const read = await readConfiguration(repository.root)

      expect(read._tag === 'ConfigurationRefused' && read.problem).toMatch(
        /^note-copies\.config\.ts is invalid: copies\.0\.note: [^;]+; copies\.0\.converter: is not a converter, give one the package exports, such as convertToClaudeCodeRule$/,
      )
    })
  })

  describe('Scenario: A copy path ending with a slash is refused', () => {
    it('refuses a copy path that ends with a slash', async () => {
      using repository = createScratchRepositoryFixture()

      repository.write(
        CONFIGURATION_FILE,
        createConfigurationFileFixture({ copies: [{ note: CACHING_NOTE, copy: 'rules/' }] }),
      )

      expect(await readConfiguration(repository.root)).toEqual({
        _tag: 'ConfigurationRefused',
        problem: 'note-copies.config.ts names the copy rules/ as a folder',
        fix: 'give the path of a file',
      })
    })
  })

  describe('Scenario: A copy path naming an existing folder is refused', () => {
    it('refuses a copy path the repository holds as a folder', async () => {
      using repository = createScratchRepositoryFixture()

      repository.write('rules/caching.md', 'a rule\n')
      repository.write(
        CONFIGURATION_FILE,
        createConfigurationFileFixture({ copies: [{ note: CACHING_NOTE, copy: 'rules' }] }),
      )

      expect(await readConfiguration(repository.root)).toEqual({
        _tag: 'ConfigurationRefused',
        problem: 'note-copies.config.ts names the copy rules as a folder',
        fix: 'give the path of a file',
      })
    })
  })
})
