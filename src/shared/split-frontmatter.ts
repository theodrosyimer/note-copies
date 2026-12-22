// src/shared/split-frontmatter.ts
//
// A Markdown file cut at its frontmatter, byte for byte: the frontmatter is the file's first line
// when it is exactly `---`, through the next line that is exactly `---`, that line's line break
// included; the body is every byte after it. A file whose first line is not `---` is all body. A
// file that opens a frontmatter and never closes it is refused, since where its body starts is
// unknown.

import type { NoteConversion } from '#/shared/note-conversion'

export type SplitFile =
  | { readonly _tag: 'NoFrontmatter'; readonly body: string }
  | {
      readonly _tag: 'Frontmatter'
      readonly block: string
      readonly lines: ReadonlyArray<string>
      readonly body: string
    }
  | { readonly _tag: 'UnclosedFrontmatter' }

const DELIMITER = '---'

// How a converter refuses a note whose frontmatter never closes.
export const UNCLOSED_FRONTMATTER = {
  _tag: 'NoteRefused',
  reason: 'opens a frontmatter that never closes',
  fix: 'end it with a line holding only ---',
} as const satisfies NoteConversion

export const splitFrontmatter = (text: string): SplitFile => {
  const lines = text.split('\n')

  if (lines[0] !== DELIMITER) return { _tag: 'NoFrontmatter', body: text }

  const closing = lines.indexOf(DELIMITER, 1)

  if (closing === -1) return { _tag: 'UnclosedFrontmatter' }

  const head = lines.slice(0, closing + 1).join('\n')
  const block = text.length > head.length ? `${head}\n` : head

  return {
    _tag: 'Frontmatter',
    block,
    lines: lines.slice(1, closing),
    body: text.substring(block.length),
  }
}
