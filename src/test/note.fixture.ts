// src/test/note.fixture.ts
//
// A vault note's text: a frontmatter holding the vault's own keys (and any line a test adds), then
// its body. The note paths and copy paths are samples, in two folders of the vault.

export const LINKED_NOTE = 'programming/20260101000001-linked-note.md'

export const LINKED_COPY = 'other/linked.md'

export const SECOND_NOTE = 'programming/20260101000003-second-note.md'

export const SECOND_COPY = 'other/second.md'

export const SAMPLE_NOTE = '@inbox/20260101000000-sample-note.md'

export const SAMPLE_COPY = 'folder/sample.md'

export const DEEP_NOTE = 'programming/20260101000004-deep-note.md'

export const DEEP_COPY = 'one/two/three/deep.md'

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

export const LINKED_BODY = '\n# Sample Note\n\nA sentence.\n'

// What the linked note gives: its body under a `paths:` frontmatter.
export const LINKED_RULE = `---\npaths:\n${PATH_ITEM}\n---\n${LINKED_BODY}`

export const SECOND_BODY = '\n\n# Sample Note\n\nA sentence.\n'

// What the second note gives: its body from its first non-blank line, with no frontmatter.
export const SECOND_RULE = '# Sample Note\n\nA sentence.\n'

export const SAMPLE_BODY = '\n# Sample Note\n\nA sentence.\n'

export const SAMPLE_RULE = `---\npaths:\n${PATH_ITEM}\n---\n${SAMPLE_BODY}`

export const createNoteFixture = ({
  frontmatter = VAULT_KEYS,
  body,
}: {
  readonly frontmatter?: ReadonlyArray<string>
  readonly body: string
}): string => `${['---', ...frontmatter, '---'].join('\n')}\n${body}`

export const LINKED_NOTE_TEXT = createNoteFixture({
  frontmatter: [...VAULT_KEYS, 'claude-code-paths:', PATH_ITEM],
  body: LINKED_BODY,
})

export const SECOND_NOTE_TEXT = createNoteFixture({ body: SECOND_BODY })

export const SAMPLE_NOTE_TEXT = createNoteFixture({
  frontmatter: [...VAULT_KEYS, 'claude-code-paths:', PATH_ITEM],
  body: SAMPLE_BODY,
})
