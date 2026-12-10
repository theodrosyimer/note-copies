import { describe, expect, it } from 'vitest'

import { convertToClaudeCodeRule } from '#/slices/convert-note-to-claude-code-rule/convert-note-to-claude-code-rule'
import {
  CODE_ARCHITECTURE_BODY,
  CODE_ARCHITECTURE_NOTE_TEXT,
  NAMING_NOTE_TEXT,
  NAMING_RULE,
  PATH_ITEM,
  VAULT_KEYS,
  createNoteFixture,
} from '#/test/note.fixture'

describe('note-copies/note-copies/convert-note-to-claude-code-rule', () => {
  describe("Scenario: The rule's frontmatter holds only paths", () => {
    it("gives the note's body, byte for byte, under a frontmatter holding only paths", () => {
      expect(convertToClaudeCodeRule(CODE_ARCHITECTURE_NOTE_TEXT)).toEqual({
        _tag: 'NoteConverted',
        frontmatter: `---\npaths:\n${PATH_ITEM}\n---\n`,
        body: CODE_ARCHITECTURE_BODY,
      })
    })
  })

  describe('Scenario: A block list of paths keeps its quotes and comments', () => {
    it('keeps each list line of claude-code-paths verbatim under paths', () => {
      const note = createNoteFixture({
        frontmatter: [
          'claude-code-paths:',
          "  - 'skills/**/*.md' # the skills",
          '  - "rules/*.md"',
          'lang: en',
        ],
        body: CODE_ARCHITECTURE_BODY,
      })

      expect(convertToClaudeCodeRule(note)).toMatchObject({
        frontmatter: `---\npaths:\n  - 'skills/**/*.md' # the skills\n  - "rules/*.md"\n---\n`,
      })
    })
  })

  describe('Scenario: A flow list of paths is kept as the value of paths', () => {
    it('keeps the flow list as the value of paths', () => {
      const note = createNoteFixture({ frontmatter: ["claude-code-paths: ['**/*.ts']"], body: '' })

      expect(convertToClaudeCodeRule(note)).toMatchObject({
        frontmatter: "---\npaths: ['**/*.ts']\n---\n",
      })
    })
  })

  describe('Scenario: A note without claude-code-paths gives its body alone', () => {
    it('gives the body from its first non-blank line, with no frontmatter', () => {
      expect(convertToClaudeCodeRule(NAMING_NOTE_TEXT)).toEqual({
        _tag: 'NoteConverted',
        frontmatter: '',
        body: NAMING_RULE,
      })
    })
  })

  describe('Scenario: Whitespace-only lines after the vault frontmatter are dropped', () => {
    it('drops the blank and whitespace-only lines before the first line of text, and keeps the rest', () => {
      const note = createNoteFixture({ body: '\n \n\t\n# Title\n\n\nText.\n' })

      expect(convertToClaudeCodeRule(note)).toEqual({
        _tag: 'NoteConverted',
        frontmatter: '',
        body: '# Title\n\n\nText.\n',
      })
    })
  })

  describe('Scenario: A note with no frontmatter is copied whole', () => {
    it('copies a note with no frontmatter whole, its leading blank line included', () => {
      expect(convertToClaudeCodeRule('\n# No frontmatter\n')).toEqual({
        _tag: 'NoteConverted',
        frontmatter: '',
        body: '\n# No frontmatter\n',
      })
    })
  })

  describe('Scenario: An empty note gives an empty rule', () => {
    it('gives an empty rule from an empty note', () => {
      expect(convertToClaudeCodeRule('')).toEqual({
        _tag: 'NoteConverted',
        frontmatter: '',
        body: '',
      })
    })
  })

  describe('Scenario: A frontmatter that never closes is refused', () => {
    it('refuses a note whose frontmatter never closes', () => {
      expect(convertToClaudeCodeRule('---\ntags: [x]\n# Code Architecture\n')).toEqual({
        _tag: 'NoteRefused',
        reason: 'opens a frontmatter that never closes: end it with a line holding only ---',
      })
    })
  })

  describe('Scenario: A claude-code-paths with no path is refused', () => {
    it('refuses a claude-code-paths that lists no path', () => {
      const note = createNoteFixture({
        frontmatter: ['claude-code-paths:', 'lang: en'],
        body: '',
      })

      expect(convertToClaudeCodeRule(note)).toEqual({
        _tag: 'NoteRefused',
        reason:
          'lists claude-code-paths with no path: give it at least one glob, or remove the key',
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

      expect(convertToClaudeCodeRule(note)).toEqual({
        _tag: 'NoteRefused',
        reason: 'holds claude-code-paths twice: keep one',
      })
    })
  })

  describe('Scenario: A body that starts right after the frontmatter keeps its blank lines', () => {
    it('drops no blank line from a body whose first line is text', () => {
      const note = createNoteFixture({ body: '# Title\n\nText.\n' })

      expect(convertToClaudeCodeRule(note)).toEqual({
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

      expect(convertToClaudeCodeRule(note)).toEqual({
        _tag: 'NoteRefused',
        reason:
          'lists claude-code-paths with no path: give it at least one glob, or remove the key',
      })
    })
  })
})
