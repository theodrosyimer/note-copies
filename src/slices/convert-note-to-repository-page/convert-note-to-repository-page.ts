// src/slices/convert-note-to-repository-page/convert-note-to-repository-page.ts
//
// The page of a repository a vault note gives: its body, without the vault's frontmatter and the
// blank lines that followed it, each wiki-link to a note the repository copies made a relative
// Markdown link to that copy.

import { posix } from 'node:path'

import { dropLeadingBlankLines } from '#/shared/drop-leading-blank-lines'
import type { Converter, ConverterContext } from '#/shared/note-conversion'
import { UNCLOSED_FRONTMATTER_REASON, splitFrontmatter } from '#/shared/split-frontmatter'

const HEADING_LINK = /\[\[#([^\]|]+)(?:\|([^\]]+))?\]\]/g

const WIKI_LINK = /\[\[([^\]|#]+)(?:#([^\]|]+))?(?:\|([^\]]+))?\]\]/g

const getNoteName = (note: string): string => posix.basename(note, '.md')

const PUNCTUATION = /[^\p{L}\p{N}\s_-]/gu

// The anchor a Markdown renderer gives a heading: lower case, every punctuation mark but the
// hyphen and the underscore dropped, a hyphen for each space.
const getHeadingAnchor = (heading: string): string =>
  heading.toLowerCase().replace(PUNCTUATION, '').replaceAll(' ', '-')

const convertLinks = (body: string, { copy, copies }: ConverterContext): string =>
  body
    .replace(
      HEADING_LINK,
      (_link, heading: string, alias: string | undefined) =>
        `[${alias ?? heading}](#${getHeadingAnchor(heading)})`,
    )
    .replace(
      WIKI_LINK,
      (_link, name: string, heading: string | undefined, alias: string | undefined) => {
        const target = copies.find((listed) => getNoteName(listed.note) === name)
        const fileName = heading === undefined ? name : `${name}#${heading}`

        if (target === undefined) return fileName

        const anchor = heading === undefined ? '' : `#${getHeadingAnchor(heading)}`

        return `[${alias ?? fileName}](${posix.relative(posix.dirname(copy), target.copy)}${anchor})`
      },
    )

const INLINE_CODE = /(`[^`]*`)/

// The text of a line outside its inline code spans goes through `convert`; each span is kept.
const convertOutsideInlineCode = (line: string, convert: (text: string) => string): string =>
  line
    .split(INLINE_CODE)
    .map((part) => (INLINE_CODE.test(part) ? part : convert(part)))
    .join('')

// Each line outside a fenced code block goes through `convert`; a code block is kept as it is.
const convertOutsideCode = (body: string, convert: (line: string) => string): string =>
  body
    .split('\n')
    .reduce<{ readonly lines: ReadonlyArray<string>; readonly inCode: boolean }>(
      ({ lines, inCode }, line) => {
        const fence = line.startsWith('```')

        return {
          lines: [...lines, inCode || fence ? line : convert(line)],
          inCode: fence ? !inCode : inCode,
        }
      },
      { lines: [], inCode: false },
    )
    .lines.join('\n')

const convertBody = (body: string, context: ConverterContext): string =>
  convertOutsideCode(body, (line) =>
    convertOutsideInlineCode(line, (text) => convertLinks(text, context)),
  )

export const convertToRepositoryPage: Converter = (note, context) => {
  const split = splitFrontmatter(note)

  if (split._tag === 'NoFrontmatter')
    return { _tag: 'NoteConverted', frontmatter: '', body: convertBody(split.body, context) }

  if (split._tag === 'UnclosedFrontmatter')
    return { _tag: 'NoteRefused', reason: UNCLOSED_FRONTMATTER_REASON }

  return {
    _tag: 'NoteConverted',
    frontmatter: '',
    body: convertBody(dropLeadingBlankLines(split.body), context),
  }
}
