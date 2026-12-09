// The note copies (note-copies-answer.ts, its record note-copies.decisions.json): each scenario
// writes vault notes under a scratch home and rule copies under a scratch repository, and reads what
// the check, or the sync, prints and its exit status.

import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

import { expect, it } from 'vitest'

import { answerNoteCopies } from '#/note-copies-answer'
import type { ScratchRepository } from '#/scratch-repository.fixture'
import { createScratchRepositoryFixture } from '#/scratch-repository.fixture'

const ARCHITECTURE_NOTE = 'programming/20261103131500-code-architecture.md'

const NAMING_NOTE = 'programming/20261103131501-naming-conventions.md'

const ARCHITECTURE_RULE = 'rules/code-architecture.md'

const NAMING_RULE = 'rules/naming-conventions.md'

const RUNNING_TESTS_NOTE = 'programming/20261115161314-expo-monorepo-vitest-reference.md'

const RUNNING_TESTS_COPY = 'skills/frontend-architecture/references/running-tests.md'

const CACHING_NOTE = '@inbox/20261029120640-caching-rules.md'

const CACHING_RULE = 'rules/caching.md'

const ENVIRONMENTS_NOTE = 'programming/20261208222300-environments-and-deployment-environments.md'

const ENVIRONMENTS_RULE = 'rules/environments.md'

const SETUP_NOTE = 'programming/20261209141651-set-up-1password-for-a-project.md'

const SETUP_RULE = 'rules/set-up-1password.md'

const CONTRACT_NOTE = 'programming/20261209185732-package-contract-and-its-reference.md'

const CONTRACT_RULE = 'rules/package-contract-and-its-reference.md'

const DEFAULT_VAULT = 'home/Dropbox/notes'

const PATH_ITEM = "  - '**/*.{ts,mts,md}'"

const VAULT_KEYS = [
  'tags: [programming, reference, architecture]',
  'aliases:',
  '  - "Code Organization"',
  'created: 2026-11-03',
  'lang: en',
  'up:',
  '  - "[[architecture]]"',
]

const ARCHITECTURE_BODY = '\n# Code Architecture\n\nEvery function has its own file.\n'

const NAMING_BODY = '\n\n# Naming Conventions\n\nNever use abbreviations.\n'

// The rule a note without claude-code-paths gives: its body from its first non-blank line.
const NAMING_RULE_TEXT = '# Naming Conventions\n\nNever use abbreviations.\n'

const RUNNING_TESTS_BODY = '\n# Expo Monorepo Vitest Reference\n\nOne vitest run.\n'

const RUNNING_TESTS_COPY_TEXT = '# Expo Monorepo Vitest Reference\n\nOne vitest run.\n'

const CACHING_BODY = '\n# Caching Rules\n\nCaching lives in infrastructure.\n'

const ENVIRONMENTS_BODY = '\n# Environments and deployment environments\n\nOne word per meaning.\n'

// The rule a note without claude-code-paths gives: its body from its first non-blank line.
const ENVIRONMENTS_RULE_TEXT =
  '# Environments and deployment environments\n\nOne word per meaning.\n'

const SETUP_BODY = '\n# Set up 1Password for a project\n\nOnce per repository.\n'

// The rule a note without claude-code-paths gives: its body from its first non-blank line.
const SETUP_RULE_TEXT = '# Set up 1Password for a project\n\nOnce per repository.\n'

const CONTRACT_BODY = "\n# A package's contract and its reference\n\nOne contract per package.\n"

const CONTRACT_RULE_TEXT = "# A package's contract and its reference\n\nOne contract per package.\n"

const createNote = (frontmatter: ReadonlyArray<string>, body: string): string =>
  `${['---', ...frontmatter, '---'].join('\n')}\n${body}`

const ARCHITECTURE_NOTE_TEXT = createNote(
  [...VAULT_KEYS, 'claude-code-paths:', PATH_ITEM],
  ARCHITECTURE_BODY,
)

const NAMING_NOTE_TEXT = createNote(VAULT_KEYS, NAMING_BODY)

const RUNNING_TESTS_NOTE_TEXT = createNote(VAULT_KEYS, RUNNING_TESTS_BODY)

const CACHING_NOTE_TEXT = createNote([...VAULT_KEYS, 'claude-code-paths:', PATH_ITEM], CACHING_BODY)

const ENVIRONMENTS_NOTE_TEXT = createNote(VAULT_KEYS, ENVIRONMENTS_BODY)

const SETUP_NOTE_TEXT = createNote(VAULT_KEYS, SETUP_BODY)

const CONTRACT_NOTE_TEXT = createNote(VAULT_KEYS, CONTRACT_BODY)

const CACHING_RULE_TEXT = `---\npaths:\n${PATH_ITEM}\n---\n${CACHING_BODY}`

const ARCHITECTURE_RULE_TEXT = `---\npaths:\n${PATH_ITEM}\n---\n${ARCHITECTURE_BODY}`

const createEnvironment = (
  repository: ScratchRepository,
  overrides: Readonly<Record<string, string>> = {},
): Readonly<Record<string, string | undefined>> => ({
  ...process.env,
  HOME: join(repository.root, 'home'),
  NOTES_VAULT: undefined,
  ALLOW_MISSING_NOTES_VAULT: undefined,
  ...overrides,
})

const writeNotes = (repository: ScratchRepository, vault: string = DEFAULT_VAULT): void => {
  repository.write(`${vault}/${ARCHITECTURE_NOTE}`, ARCHITECTURE_NOTE_TEXT)
  repository.write(`${vault}/${NAMING_NOTE}`, NAMING_NOTE_TEXT)
  repository.write(`${vault}/${RUNNING_TESTS_NOTE}`, RUNNING_TESTS_NOTE_TEXT)
  repository.write(`${vault}/${CACHING_NOTE}`, CACHING_NOTE_TEXT)
  repository.write(`${vault}/${ENVIRONMENTS_NOTE}`, ENVIRONMENTS_NOTE_TEXT)
  repository.write(`${vault}/${SETUP_NOTE}`, SETUP_NOTE_TEXT)
  repository.write(`${vault}/${CONTRACT_NOTE}`, CONTRACT_NOTE_TEXT)
}

const writeCopiesInSync = (repository: ScratchRepository): void => {
  repository.write(ARCHITECTURE_RULE, ARCHITECTURE_RULE_TEXT)
  repository.write(NAMING_RULE, NAMING_RULE_TEXT)
  repository.write(RUNNING_TESTS_COPY, RUNNING_TESTS_COPY_TEXT)
  repository.write(CACHING_RULE, CACHING_RULE_TEXT)
  repository.write(ENVIRONMENTS_RULE, ENVIRONMENTS_RULE_TEXT)
  repository.write(SETUP_RULE, SETUP_RULE_TEXT)
  repository.write(CONTRACT_RULE, CONTRACT_RULE_TEXT)
}

const readRule = (repository: ScratchRepository, rule: string): string =>
  readFileSync(join(repository.root, rule), 'utf8')

const DRIFT_ADVICE = 'edit the vault note, never this copy, then run pnpm sync:vault-copies'

it('note-copies/copies-in-sync-pass', () => {
  using repository = createScratchRepositoryFixture()

  writeNotes(repository)
  writeCopiesInSync(repository)

  expect(answerNoteCopies(repository.root, createEnvironment(repository), 'check')).toEqual({
    output: '',
    exit: 0,
  })
})

it('note-copies/vault-only-keys-never-reach-the-rule', () => {
  using repository = createScratchRepositoryFixture()

  writeNotes(repository)

  answerNoteCopies(repository.root, createEnvironment(repository), 'write')

  expect(readRule(repository, ARCHITECTURE_RULE)).toBe(ARCHITECTURE_RULE_TEXT)
})

it('note-copies/claude-code-paths-copied-verbatim-as-paths', () => {
  using repository = createScratchRepositoryFixture()

  const items = ["  - 'skills/**/*.md' # the skills", '  - "rules/*.md"']

  repository.write(
    `${DEFAULT_VAULT}/${ARCHITECTURE_NOTE}`,
    createNote(['claude-code-paths:', ...items, 'lang: en'], ARCHITECTURE_BODY),
  )
  repository.write(
    `${DEFAULT_VAULT}/${NAMING_NOTE}`,
    createNote(["claude-code-paths: ['**/*.ts']"], NAMING_BODY),
  )
  repository.write(`${DEFAULT_VAULT}/${RUNNING_TESTS_NOTE}`, RUNNING_TESTS_NOTE_TEXT)
  repository.write(`${DEFAULT_VAULT}/${CACHING_NOTE}`, CACHING_NOTE_TEXT)
  repository.write(`${DEFAULT_VAULT}/${ENVIRONMENTS_NOTE}`, ENVIRONMENTS_NOTE_TEXT)
  repository.write(`${DEFAULT_VAULT}/${SETUP_NOTE}`, SETUP_NOTE_TEXT)
  repository.write(`${DEFAULT_VAULT}/${CONTRACT_NOTE}`, CONTRACT_NOTE_TEXT)

  answerNoteCopies(repository.root, createEnvironment(repository), 'write')

  expect(readRule(repository, ARCHITECTURE_RULE)).toBe(
    `---\npaths:\n${items.join('\n')}\n---\n${ARCHITECTURE_BODY}`,
  )
  expect(readRule(repository, NAMING_RULE)).toBe(`---\npaths: ['**/*.ts']\n---\n${NAMING_BODY}`)
})

it('note-copies/note-without-claude-code-paths-gives-a-rule-without-frontmatter', () => {
  using repository = createScratchRepositoryFixture()

  writeNotes(repository)

  answerNoteCopies(repository.root, createEnvironment(repository), 'write')

  expect(readRule(repository, NAMING_RULE)).toBe(NAMING_RULE_TEXT)
})

it('note-copies/blank-lines-after-the-vault-frontmatter-dropped', () => {
  using repository = createScratchRepositoryFixture()

  writeNotes(repository)
  repository.write(
    `${DEFAULT_VAULT}/${NAMING_NOTE}`,
    createNote(VAULT_KEYS, '\n \n\t\n# Title\n\n\nText.\n'),
  )
  repository.write(`${DEFAULT_VAULT}/${ARCHITECTURE_NOTE}`, '\n# No frontmatter\n')

  answerNoteCopies(repository.root, createEnvironment(repository), 'write')

  expect(readRule(repository, NAMING_RULE)).toBe('# Title\n\n\nText.\n')
  expect(readRule(repository, ARCHITECTURE_RULE)).toBe('\n# No frontmatter\n')
})

it('note-copies/skill-reference-copied-from-its-note', () => {
  using repository = createScratchRepositoryFixture()

  writeNotes(repository)

  answerNoteCopies(repository.root, createEnvironment(repository), 'write')

  expect(readRule(repository, RUNNING_TESTS_COPY)).toBe(RUNNING_TESTS_COPY_TEXT)
})

it('note-copies/sync-writes-only-what-differs', () => {
  using repository = createScratchRepositoryFixture()

  const vault = join(repository.root, DEFAULT_VAULT)

  writeNotes(repository)
  repository.write(NAMING_RULE, NAMING_RULE_TEXT)
  repository.write(RUNNING_TESTS_COPY, RUNNING_TESTS_COPY_TEXT)

  expect(answerNoteCopies(repository.root, createEnvironment(repository), 'write')).toEqual({
    output: [
      `wrote ${ARCHITECTURE_RULE} from ${vault}/${ARCHITECTURE_NOTE}`,
      `wrote ${CACHING_RULE} from ${vault}/${CACHING_NOTE}`,
      `wrote ${ENVIRONMENTS_RULE} from ${vault}/${ENVIRONMENTS_NOTE}`,
      `wrote ${SETUP_RULE} from ${vault}/${SETUP_NOTE}`,
      `wrote ${CONTRACT_RULE} from ${vault}/${CONTRACT_NOTE}`,
      '',
    ].join('\n'),
    exit: 0,
  })
  expect(readRule(repository, CACHING_RULE)).toBe(CACHING_RULE_TEXT)
  expect(readRule(repository, ENVIRONMENTS_RULE)).toBe(ENVIRONMENTS_RULE_TEXT)
  expect(readRule(repository, SETUP_RULE)).toBe(SETUP_RULE_TEXT)
  expect(readRule(repository, CONTRACT_RULE)).toBe(CONTRACT_RULE_TEXT)
  expect(answerNoteCopies(repository.root, createEnvironment(repository), 'write')).toEqual({
    output: '',
    exit: 0,
  })
  expect(answerNoteCopies(repository.root, createEnvironment(repository), 'check')).toEqual({
    output: '',
    exit: 0,
  })
})

it('note-copies/drifted-copy-refused', () => {
  using repository = createScratchRepositoryFixture()

  writeNotes(repository)
  repository.write(
    ARCHITECTURE_RULE,
    ARCHITECTURE_RULE_TEXT.replace('has its own file', 'shares a file'),
  )
  repository.write(NAMING_RULE, `---\npaths:\n${PATH_ITEM}\nlang: en\n---\n${NAMING_RULE_TEXT}`)
  repository.write(RUNNING_TESTS_COPY, RUNNING_TESTS_COPY_TEXT)
  repository.write(CACHING_RULE, CACHING_RULE_TEXT)
  repository.write(ENVIRONMENTS_RULE, ENVIRONMENTS_RULE_TEXT)
  repository.write(SETUP_RULE, SETUP_RULE_TEXT)
  repository.write(CONTRACT_RULE, CONTRACT_RULE_TEXT)

  expect(answerNoteCopies(repository.root, createEnvironment(repository), 'check')).toEqual({
    output: [
      `${ARCHITECTURE_RULE}:8: differs in its body from what the vault note ${ARCHITECTURE_NOTE} gives: ${DRIFT_ADVICE}`,
      `${NAMING_RULE}:1: differs in its frontmatter from what the vault note ${NAMING_NOTE} gives: ${DRIFT_ADVICE}`,
      '',
    ].join('\n'),
    exit: 1,
  })

  repository.write(ARCHITECTURE_RULE, ARCHITECTURE_BODY.substring(1))
  repository.write(NAMING_RULE, NAMING_RULE_TEXT)

  expect(answerNoteCopies(repository.root, createEnvironment(repository), 'check')).toEqual({
    output: `${ARCHITECTURE_RULE}:1: differs in its frontmatter and its body from what the vault note ${ARCHITECTURE_NOTE} gives: ${DRIFT_ADVICE}\n`,
    exit: 1,
  })
})

it('note-copies/missing-copy-refused', () => {
  using repository = createScratchRepositoryFixture()

  writeNotes(repository)
  repository.write(ARCHITECTURE_RULE, ARCHITECTURE_RULE_TEXT)
  repository.write(RUNNING_TESTS_COPY, RUNNING_TESTS_COPY_TEXT)
  repository.write(CACHING_RULE, CACHING_RULE_TEXT)
  repository.write(ENVIRONMENTS_RULE, ENVIRONMENTS_RULE_TEXT)
  repository.write(SETUP_RULE, SETUP_RULE_TEXT)
  repository.write(CONTRACT_RULE, CONTRACT_RULE_TEXT)

  expect(answerNoteCopies(repository.root, createEnvironment(repository), 'check')).toEqual({
    output: `${NAMING_RULE}:0: is missing: run pnpm sync:vault-copies to write it from the vault note ${NAMING_NOTE}\n`,
    exit: 1,
  })
})

it('note-copies/missing-note-refused', () => {
  using repository = createScratchRepositoryFixture()

  const fault = `${NAMING_RULE}:0: its vault note ${join(repository.root, DEFAULT_VAULT, NAMING_NOTE)} is missing: restore the note, or change the copy list in src/note-copy-list.ts\n`

  repository.write(`${DEFAULT_VAULT}/${ARCHITECTURE_NOTE}`, ARCHITECTURE_NOTE_TEXT)
  repository.write(`${DEFAULT_VAULT}/${RUNNING_TESTS_NOTE}`, RUNNING_TESTS_NOTE_TEXT)
  repository.write(`${DEFAULT_VAULT}/${CACHING_NOTE}`, CACHING_NOTE_TEXT)
  repository.write(`${DEFAULT_VAULT}/${ENVIRONMENTS_NOTE}`, ENVIRONMENTS_NOTE_TEXT)
  repository.write(`${DEFAULT_VAULT}/${SETUP_NOTE}`, SETUP_NOTE_TEXT)
  repository.write(`${DEFAULT_VAULT}/${CONTRACT_NOTE}`, CONTRACT_NOTE_TEXT)
  writeCopiesInSync(repository)

  expect(answerNoteCopies(repository.root, createEnvironment(repository), 'check')).toEqual({
    output: fault,
    exit: 1,
  })

  repository.write(ARCHITECTURE_RULE, 'stale\n')

  expect(answerNoteCopies(repository.root, createEnvironment(repository), 'write')).toEqual({
    output: fault,
    exit: 1,
  })
  expect(readRule(repository, ARCHITECTURE_RULE)).toBe('stale\n')
})

it('note-copies/malformed-note-refused', () => {
  using repository = createScratchRepositoryFixture()

  const vault = join(repository.root, DEFAULT_VAULT)

  repository.write(`${DEFAULT_VAULT}/${ARCHITECTURE_NOTE}`, '---\ntags: [x]\n# Code Architecture\n')
  repository.write(
    `${DEFAULT_VAULT}/${NAMING_NOTE}`,
    createNote(['claude-code-paths:', 'lang: en'], NAMING_BODY),
  )
  repository.write(`${DEFAULT_VAULT}/${RUNNING_TESTS_NOTE}`, RUNNING_TESTS_NOTE_TEXT)
  repository.write(`${DEFAULT_VAULT}/${CACHING_NOTE}`, CACHING_NOTE_TEXT)
  repository.write(`${DEFAULT_VAULT}/${ENVIRONMENTS_NOTE}`, ENVIRONMENTS_NOTE_TEXT)
  repository.write(`${DEFAULT_VAULT}/${SETUP_NOTE}`, SETUP_NOTE_TEXT)
  repository.write(`${DEFAULT_VAULT}/${CONTRACT_NOTE}`, CONTRACT_NOTE_TEXT)

  expect(answerNoteCopies(repository.root, createEnvironment(repository), 'write')).toEqual({
    output: [
      `${ARCHITECTURE_RULE}:0: its vault note ${vault}/${ARCHITECTURE_NOTE} opens a frontmatter that never closes: end it with a line holding only ---`,
      `${NAMING_RULE}:0: its vault note ${vault}/${NAMING_NOTE} lists claude-code-paths with no path: give it at least one glob, or remove the key`,
      '',
    ].join('\n'),
    exit: 1,
  })
  expect(existsSync(join(repository.root, ARCHITECTURE_RULE))).toBe(false)
  expect(existsSync(join(repository.root, NAMING_RULE))).toBe(false)
  expect(existsSync(join(repository.root, RUNNING_TESTS_COPY))).toBe(false)
  expect(existsSync(join(repository.root, CACHING_RULE))).toBe(false)
  expect(existsSync(join(repository.root, ENVIRONMENTS_RULE))).toBe(false)
  expect(existsSync(join(repository.root, SETUP_RULE))).toBe(false)
  expect(existsSync(join(repository.root, CONTRACT_RULE))).toBe(false)

  repository.write(`${DEFAULT_VAULT}/${ARCHITECTURE_NOTE}`, ARCHITECTURE_NOTE_TEXT)
  repository.write(
    `${DEFAULT_VAULT}/${NAMING_NOTE}`,
    createNote(['claude-code-paths:', PATH_ITEM, 'claude-code-paths:', PATH_ITEM], NAMING_BODY),
  )
  writeCopiesInSync(repository)

  expect(answerNoteCopies(repository.root, createEnvironment(repository), 'check')).toEqual({
    output: `${NAMING_RULE}:0: its vault note ${vault}/${NAMING_NOTE} holds claude-code-paths twice: keep one\n`,
    exit: 1,
  })
})

it('note-copies/missing-vault-refused-with-its-own-exit', () => {
  using repository = createScratchRepositoryFixture()

  const vault = join(repository.root, DEFAULT_VAULT)

  writeCopiesInSync(repository)

  expect(answerNoteCopies(repository.root, createEnvironment(repository), 'check')).toEqual({
    output: `the notes vault ${vault} is missing, so the vault copies cannot be checked against it: set NOTES_VAULT to the vault's folder (default ~/Dropbox/notes), or set ALLOW_MISSING_NOTES_VAULT=1 to skip this check on a machine without the vault\n`,
    exit: 3,
  })
  expect(answerNoteCopies(repository.root, createEnvironment(repository), 'write')).toEqual({
    output: `the notes vault ${vault} is missing, so the vault copies cannot be written from it: set NOTES_VAULT to the vault's folder (default ~/Dropbox/notes)\n`,
    exit: 3,
  })
})

it('note-copies/missing-vault-allowed-only-when-opted-out', () => {
  using repository = createScratchRepositoryFixture()

  const vault = join(repository.root, DEFAULT_VAULT)
  const optedOut = createEnvironment(repository, { ALLOW_MISSING_NOTES_VAULT: '1' })

  writeCopiesInSync(repository)

  expect(answerNoteCopies(repository.root, optedOut, 'check')).toEqual({
    output: `skipped: the notes vault ${vault} is missing and ALLOW_MISSING_NOTES_VAULT=1, so the vault copies were not checked against it\n`,
    exit: 0,
  })
  expect(answerNoteCopies(repository.root, optedOut, 'write').exit).toBe(3)
  expect(
    answerNoteCopies(
      repository.root,
      createEnvironment(repository, { ALLOW_MISSING_NOTES_VAULT: 'true' }),
      'check',
    ).exit,
  ).toBe(3)

  writeNotes(repository)
  repository.write(NAMING_RULE, 'drifted\n')

  expect(answerNoteCopies(repository.root, optedOut, 'check').exit).toBe(1)
})

it('note-copies/vault-folder-from-the-environment', () => {
  using repository = createScratchRepositoryFixture()

  writeNotes(repository, 'home/elsewhere')
  writeNotes(repository, 'absolute/vault')
  writeCopiesInSync(repository)

  expect(
    answerNoteCopies(
      repository.root,
      createEnvironment(repository, { NOTES_VAULT: '~/elsewhere' }),
      'check',
    ),
  ).toEqual({ output: '', exit: 0 })
  expect(
    answerNoteCopies(
      repository.root,
      createEnvironment(repository, { NOTES_VAULT: join(repository.root, 'absolute/vault') }),
      'check',
    ),
  ).toEqual({ output: '', exit: 0 })
  expect(
    answerNoteCopies(
      repository.root,
      createEnvironment(repository, { NOTES_VAULT: 'absolute/vault' }),
      'check',
    ),
  ).toEqual({
    output:
      'NOTES_VAULT is absolute/vault, a relative path: set it to an absolute path or one starting with ~/\n',
    exit: 1,
  })
})
