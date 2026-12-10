// src/shared/drop-leading-blank-lines.ts
//
// A body without the blank (or whitespace-only) lines before its first line of text: the lines
// that separated the vault's frontmatter from the body, which a copy without that frontmatter has
// nothing to separate (the owner, 2026-11-03). Every other byte is kept.

const LEADING_BLANK_LINES = /^(?:[ \t]*\n)+/

export const dropLeadingBlankLines = (body: string): string => body.replace(LEADING_BLANK_LINES, '')
