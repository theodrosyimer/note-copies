import { describe, expect, it } from 'vitest'

import { convertToClaudeCodeRule } from '#/slices/convert-note-to-claude-code-rule/convert-note-to-claude-code-rule'
import { createConverterContextFixture } from '#/test/converter-context.fixture'
import {
  LINKED_BODY,
  LINKED_NOTE_TEXT,
  PATH_ITEM,
  SECOND_NOTE_TEXT,
  SECOND_RULE,
  VAULT_KEYS,
  createNoteFixture,
} from '#/test/note.fixture'

const convert = (note: string) => convertToClaudeCodeRule(note, createConverterContextFixture())

describe('note-copies/note-copies/convert-note-to-claude-code-rule', () => {
  describe("Scenario: The rule's frontmatter holds only paths", () => {
    it("gives the note's body, byte for byte, under a frontmatter holding only paths", () => {
      expect(convert(LINKED_NOTE_TEXT)).toEqual({
        _tag: 'NoteConverted',
        frontmatter: `---\npaths:\n${PATH_ITEM}\n---\n`,
        body: LINKED_BODY,
      })
    })
  })

  describe('Scenario: A block list of paths keeps its quotes and comments', () => {
    it('keeps each list line of claude-code-paths verbatim under paths', () => {
      const note = createNoteFixture({
        frontmatter: [
          'claude-code-paths:',
          "  - 'folder/**/*.md' # a comment",
          '  - "other/*.md"',
          'lang: en',
        ],
        body: LINKED_BODY,
      })

      expect(convert(note)).toMatchObject({
        frontmatter: `---\npaths:\n  - 'folder/**/*.md' # a comment\n  - "other/*.md"\n---\n`,
      })
    })
  })

  describe('Scenario: A flow list of paths is kept as the value of paths', () => {
    it('keeps the flow list as the value of paths', () => {
      const note = createNoteFixture({ frontmatter: ["claude-code-paths: ['**/*.ts']"], body: '' })

      expect(convert(note)).toMatchObject({ frontmatter: "---\npaths: ['**/*.ts']\n---\n" })
    })
  })

  describe('Scenario: A note without claude-code-paths gives its body alone', () => {
    it('gives the body from its first non-blank line, with no frontmatter', () => {
      expect(convert(SECOND_NOTE_TEXT)).toEqual({
        _tag: 'NoteConverted',
        frontmatter: '',
        body: SECOND_RULE,
      })
    })
  })

  describe('Scenario: Whitespace-only lines after the vault frontmatter are dropped', () => {
    it('drops the blank and whitespace-only lines before the first line of text, and keeps the rest', () => {
      const note = createNoteFixture({ body: '\n \n\t\n# Title\n\n\nText.\n' })

      expect(convert(note)).toEqual({
        _tag: 'NoteConverted',
        frontmatter: '',
        body: '# Title\n\n\nText.\n',
      })
    })
  })

  describe('Scenario: A note with no frontmatter is copied whole', () => {
    it('copies a note with no frontmatter whole, its leading blank line included', () => {
      expect(convert('\n# No frontmatter\n')).toEqual({
        _tag: 'NoteConverted',
        frontmatter: '',
        body: '\n# No frontmatter\n',
      })
    })
  })

  describe('Scenario: An empty note gives an empty rule', () => {
    it('gives an empty rule from an empty note', () => {
      expect(convert('')).toEqual({ _tag: 'NoteConverted', frontmatter: '', body: '' })
    })
  })

  describe('Scenario: A frontmatter that never closes is refused', () => {
    it('refuses a note whose frontmatter never closes', () => {
      expect(convert('---\ntags: [x]\n# Sample Note\n')).toEqual({
        _tag: 'NoteRefused',
        reason: 'opens a frontmatter that never closes',
        fix: 'end it with a line holding only ---',
      })
    })
  })

  describe('Scenario: A claude-code-paths with no path is refused', () => {
    it('refuses a claude-code-paths that lists no path', () => {
      const note = createNoteFixture({ frontmatter: ['claude-code-paths:', 'lang: en'], body: '' })

      expect(convert(note)).toEqual({
        _tag: 'NoteRefused',
        reason: 'lists claude-code-paths with no path',
        fix: 'give it at least one glob, or remove the key',
      })
    })
  })

  describe('Scenario: A claude-code-paths given twice is refused', () => {
    it('refuses a note that holds claude-code-paths twice', () => {
      const note = createNoteFixture({
        frontmatter: [
          ...VAULT_KEYS,
          'claude-code-paths:',
          PATH_ITEM,
          'claude-code-paths:',
          PATH_ITEM,
        ],
        body: '',
      })

      expect(convert(note)).toEqual({
        _tag: 'NoteRefused',
        reason: 'holds claude-code-paths twice',
        fix: 'keep one',
      })
    })
  })

  describe('Scenario: A body that starts right after the frontmatter keeps its blank lines', () => {
    it('drops no blank line from a body whose first line is text', () => {
      const note = createNoteFixture({ body: '# Title\n\nText.\n' })

      expect(convert(note)).toEqual({
        _tag: 'NoteConverted',
        frontmatter: '',
        body: '# Title\n\nText.\n',
      })
    })
  })

  describe('Scenario: A claude-code-paths followed only by spaces is refused', () => {
    it('refuses a claude-code-paths whose value is blank and that lists no path', () => {
      const note = createNoteFixture({
        frontmatter: ['claude-code-paths:  ', 'lang: en'],
        body: '',
      })

      expect(convert(note)).toEqual({
        _tag: 'NoteRefused',
        reason: 'lists claude-code-paths with no path',
        fix: 'give it at least one glob, or remove the key',
      })
    })
  })
})
