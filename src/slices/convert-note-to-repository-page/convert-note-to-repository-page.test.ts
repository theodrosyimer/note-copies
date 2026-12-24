import { describe, expect, it } from 'vitest'

import type { ConverterContext } from '#/shared/note-conversion'
import { convertToRepositoryPage } from '#/slices/convert-note-to-repository-page/convert-note-to-repository-page'
import { LINKED_NOTE, SAMPLE_NOTE, VAULT_KEYS, createNoteFixture } from '#/test/note.fixture'

// The repository copies the sample note as the page docs/sample.md, and the linked note as
// docs/architecture/linked.md.
const CONTEXT = {
  copy: 'docs/sample.md',
  copies: [
    { note: SAMPLE_NOTE, copy: 'docs/sample.md' },
    { note: LINKED_NOTE, copy: 'docs/architecture/linked.md' },
  ],
} satisfies ConverterContext

describe('note-copies/note-copies/convert-note-to-repository-page', () => {
  describe("Scenario: A page holds the note's body without its frontmatter", () => {
    it('gives the body from its first line of text, with no frontmatter', () => {
      const note = createNoteFixture({
        frontmatter: [...VAULT_KEYS, 'claude-code-paths:', "  - '**/*.md'"],
        body: '\n# Sample Note\n\nA sentence.\n',
      })

      expect(convertToRepositoryPage(note, CONTEXT)).toEqual({
        _tag: 'NoteConverted',
        frontmatter: '',
        body: '# Sample Note\n\nA sentence.\n',
      })
    })
  })

  describe('Scenario: A note with no frontmatter gives a page of the whole note', () => {
    it('copies a note with no frontmatter whole, its leading blank line included', () => {
      expect(convertToRepositoryPage('\n# No frontmatter\n', CONTEXT)).toEqual({
        _tag: 'NoteConverted',
        frontmatter: '',
        body: '\n# No frontmatter\n',
      })
    })
  })

  describe('Scenario: An empty note gives an empty page', () => {
    it('gives an empty page from an empty note', () => {
      expect(convertToRepositoryPage('', CONTEXT)).toEqual({
        _tag: 'NoteConverted',
        frontmatter: '',
        body: '',
      })
    })
  })

  describe('Scenario: A frontmatter that never closes is refused', () => {
    it('refuses a note whose frontmatter never closes', () => {
      expect(convertToRepositoryPage('---\ntags: [x]\n# Sample Note\n', CONTEXT)).toEqual({
        _tag: 'NoteRefused',
        reason: 'opens a frontmatter that never closes',
        fix: 'end it with a line holding only ---',
      })
    })
  })

  describe('Scenario: A link to a note the repository copies becomes a relative link to its copy', () => {
    it('links to the copy by its path from the page', () => {
      expect(
        convertToRepositoryPage(
          createNoteFixture({ body: 'See [[20260101000001-linked-note]].\n' }),
          CONTEXT,
        ),
      ).toMatchObject({ body: 'See [20260101000001-linked-note](architecture/linked.md).\n' })
    })
  })

  describe('Scenario: A link to a copy in another folder climbs to it', () => {
    it('climbs out of the page folder to reach the copy', () => {
      const context = {
        copy: 'docs/guides/sample.md',
        copies: [
          { note: SAMPLE_NOTE, copy: 'docs/guides/sample.md' },
          { note: LINKED_NOTE, copy: 'other/linked.md' },
        ],
      } satisfies ConverterContext

      expect(
        convertToRepositoryPage(
          createNoteFixture({ body: '[[20260101000001-linked-note]]\n' }),
          context,
        ),
      ).toMatchObject({ body: '[20260101000001-linked-note](../../other/linked.md)\n' })
    })
  })

  describe('Scenario: A link to a note the repository does not copy becomes its name as plain text', () => {
    it('writes the name of a note no copy holds, with no link', () => {
      expect(
        convertToRepositoryPage(
          createNoteFixture({ body: 'See [[20260101000002-other-note]].\n' }),
          CONTEXT,
        ),
      ).toMatchObject({ body: 'See 20260101000002-other-note.\n' })
    })
  })

  describe('Scenario: An aliased link to a copied note shows its alias', () => {
    it('writes the alias as the text of the link to the copy', () => {
      expect(
        convertToRepositoryPage(
          createNoteFixture({ body: '[[20260101000001-linked-note|The Linked Note]]\n' }),
          CONTEXT,
        ),
      ).toMatchObject({ body: '[The Linked Note](architecture/linked.md)\n' })
    })
  })

  describe("Scenario: An aliased link to a note not copied becomes the note's name as plain text", () => {
    it('writes the name of the note, not the alias, with no link', () => {
      expect(
        convertToRepositoryPage(
          createNoteFixture({ body: '[[20260101000002-other-note|The Other Note]]\n' }),
          CONTEXT,
        ),
      ).toMatchObject({ body: '20260101000002-other-note\n' })
    })
  })

  describe('Scenario: A link to a heading of a copied note links to that heading', () => {
    it("links to the copy with the heading's anchor", () => {
      expect(
        convertToRepositoryPage(
          createNoteFixture({ body: '[[20260101000001-linked-note#Some Heading]]\n' }),
          CONTEXT,
        ),
      ).toMatchObject({
        body: '[20260101000001-linked-note#Some Heading](architecture/linked.md#some-heading)\n',
      })
    })
  })

  describe('Scenario: A link to a heading of the same note links to that heading of the page', () => {
    it("links to the heading's anchor in the page, the heading as its text", () => {
      expect(
        convertToRepositoryPage(createNoteFixture({ body: '[[#Another Heading]]\n' }), CONTEXT),
      ).toMatchObject({ body: '[Another Heading](#another-heading)\n' })
    })
  })

  describe('Scenario: Every link of a line is converted', () => {
    it('converts each link of one line', () => {
      expect(
        convertToRepositoryPage(
          createNoteFixture({
            body: '[[20260101000001-linked-note]] and [[20260101000002-other-note]]\n',
          }),
          CONTEXT,
        ),
      ).toMatchObject({
        body: '[20260101000001-linked-note](architecture/linked.md) and 20260101000002-other-note\n',
      })
    })
  })

  describe('Scenario: A link inside a fenced code block is kept as it is', () => {
    it('leaves every line of a fenced code block unchanged', () => {
      const block = '```sh\n[[ -f "$file" ]] && [[20260101000001-linked-note]]\n```\n'

      expect(convertToRepositoryPage(createNoteFixture({ body: block }), CONTEXT)).toMatchObject({
        body: block,
      })
    })
  })

  describe('Scenario: A link inside inline code is kept as it is', () => {
    it('leaves a link inside backticks unchanged, and converts the one outside', () => {
      expect(
        convertToRepositoryPage(
          createNoteFixture({
            body: 'Write `[[20260101000001-linked-note]]` for [[20260101000001-linked-note]].\n',
          }),
          CONTEXT,
        ),
      ).toMatchObject({
        body: 'Write `[[20260101000001-linked-note]]` for [20260101000001-linked-note](architecture/linked.md).\n',
      })
    })
  })

  describe('Scenario: A link in a note with no frontmatter is converted', () => {
    it('converts the links of a note that has no frontmatter', () => {
      expect(
        convertToRepositoryPage('See [[20260101000001-linked-note]].\n', CONTEXT),
      ).toMatchObject({ body: 'See [20260101000001-linked-note](architecture/linked.md).\n' })
    })
  })

  describe('Scenario: An aliased link to a heading of the same note shows its alias', () => {
    it("writes the alias as the text of the link to the heading's anchor", () => {
      expect(
        convertToRepositoryPage(
          createNoteFixture({ body: '[[#Another Heading|the alias]]\n' }),
          CONTEXT,
        ),
      ).toMatchObject({ body: '[the alias](#another-heading)\n' })
    })
  })

  describe('Scenario: A heading with punctuation links to the anchor a Markdown renderer gives it', () => {
    it('drops every punctuation mark but the hyphen from the anchor', () => {
      expect(
        convertToRepositoryPage(
          createNoteFixture({
            body: '[[20260101000001-linked-note#A Long Heading of the Note (Author, p. 12)]]\n',
          }),
          CONTEXT,
        ),
      ).toMatchObject({
        body: '[20260101000001-linked-note#A Long Heading of the Note (Author, p. 12)](architecture/linked.md#a-long-heading-of-the-note-author-p-12)\n',
      })
    })
  })
})
