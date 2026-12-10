// src/test/note.fixture.ts
//
// A vault note's text: a frontmatter holding the vault's own keys (and any line a test adds), then
// its body. The note paths and copy paths the tests use are the ones claude-code copies.

export const CODE_ARCHITECTURE_NOTE = 'programming/20261103131500-code-architecture.md'

export const CODE_ARCHITECTURE_COPY = 'rules/code-architecture.md'

export const NAMING_NOTE = 'programming/20261103131501-naming-conventions.md'

export const NAMING_COPY = 'rules/naming-conventions.md'

export const CACHING_NOTE = '@inbox/20261029120640-caching-rules.md'

export const CACHING_COPY = 'rules/caching.md'

export const RUNNING_TESTS_NOTE = 'programming/20261115161314-expo-monorepo-vitest-reference.md'

export const RUNNING_TESTS_COPY = 'skills/frontend-architecture/references/running-tests.md'

export const VAULT_KEYS = [
  'tags: [programming, reference, architecture]',
  'aliases:',
  '  - "Code Organization"',
  'created: 2026-11-03',
  'lang: en',
  'up:',
  '  - "[[architecture]]"',
]

export const PATH_ITEM = "  - '**/*.{ts,mts,md}'"

export const CODE_ARCHITECTURE_BODY = '\n# Code Architecture\n\nEvery function has its own file.\n'

// What the code-architecture note gives: its body under a `paths:` frontmatter.
export const CODE_ARCHITECTURE_RULE = `---\npaths:\n${PATH_ITEM}\n---\n${CODE_ARCHITECTURE_BODY}`

export const NAMING_BODY = '\n\n# Naming Conventions\n\nNever use abbreviations.\n'

// What the naming note gives: its body from its first non-blank line, with no frontmatter.
export const NAMING_RULE = '# Naming Conventions\n\nNever use abbreviations.\n'

export const CACHING_BODY = '\n# Caching Rules\n\nCaching lives in infrastructure.\n'

export const CACHING_RULE = `---\npaths:\n${PATH_ITEM}\n---\n${CACHING_BODY}`

export const createNoteFixture = ({
  frontmatter = VAULT_KEYS,
  body,
}: {
  readonly frontmatter?: ReadonlyArray<string>
  readonly body: string
}): string => `${['---', ...frontmatter, '---'].join('\n')}\n${body}`

export const CODE_ARCHITECTURE_NOTE_TEXT = createNoteFixture({
  frontmatter: [...VAULT_KEYS, 'claude-code-paths:', PATH_ITEM],
  body: CODE_ARCHITECTURE_BODY,
})

export const NAMING_NOTE_TEXT = createNoteFixture({ body: NAMING_BODY })

export const CACHING_NOTE_TEXT = createNoteFixture({
  frontmatter: [...VAULT_KEYS, 'claude-code-paths:', PATH_ITEM],
  body: CACHING_BODY,
})
