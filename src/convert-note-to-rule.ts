// src/convert-note-to-rule.ts
//
// The rule a vault note gives (the owner's contract, 2026-11-03): its body, byte for byte, under a
// frontmatter holding only `paths:`, Claude Code's rule key, made from the note's
// `claude-code-paths:` — the key line renamed and the lines of its list kept verbatim (indented or
// `- ` lines), so quoting and comments survive. Every other key of the note (tags, aliases, created,
// lang, up, …) stays in the vault. A note without `claude-code-paths:` gives its body alone, with no
// frontmatter, from its first non-blank line: the blank lines that separated the vault's frontmatter
// from the body go with it (the owner, 2026-11-03), and every other byte is kept. A note with no
// frontmatter at all is copied whole. A note whose frontmatter never closes, or lists the key with no
// path, or holds it twice, is refused.

import { splitFrontmatter } from '#/split-frontmatter'

export type NoteConversion =
  | { readonly _tag: 'RuleConverted'; readonly frontmatter: string; readonly body: string }
  | { readonly _tag: 'NoteRefused'; readonly reason: string }

const KEY = 'claude-code-paths:'

const RULE_KEY = 'paths:'

const LIST_LINE = /^[\s-]/

const LEADING_BLANK_LINES = /^(?:[ \t]*\n)+/

export const convertNoteToRule = (note: string): NoteConversion => {
  const split = splitFrontmatter(note)

  if (split._tag === 'UnclosedFrontmatter')
    return {
      _tag: 'NoteRefused',
      reason: 'opens a frontmatter that never closes: end it with a line holding only ---',
    }

  if (split._tag === 'NoFrontmatter')
    return { _tag: 'RuleConverted', frontmatter: '', body: split.body }

  const keyLines = split.lines.flatMap((line, index) => (line.startsWith(KEY) ? [index] : []))
  const [keyIndex] = keyLines

  if (keyIndex === undefined)
    return {
      _tag: 'RuleConverted',
      frontmatter: '',
      body: split.body.replace(LEADING_BLANK_LINES, ''),
    }

  if (keyLines.length > 1)
    return { _tag: 'NoteRefused', reason: 'holds claude-code-paths twice: keep one' }

  const rest = split.lines.slice(keyIndex + 1)
  const listEnd = rest.findIndex((line) => !LIST_LINE.test(line))
  const list = listEnd === -1 ? rest : rest.slice(0, listEnd)
  const value = (split.lines[keyIndex] ?? KEY).substring(KEY.length)

  if (value.trim() === '' && list.length === 0)
    return {
      _tag: 'NoteRefused',
      reason: 'lists claude-code-paths with no path: give it at least one glob, or remove the key',
    }

  return {
    _tag: 'RuleConverted',
    frontmatter: `${['---', `${RULE_KEY}${value}`, ...list, '---'].join('\n')}\n`,
    body: split.body,
  }
}
