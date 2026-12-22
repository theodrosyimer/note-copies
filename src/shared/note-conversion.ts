// src/shared/note-conversion.ts
//
// What a converter gives from a note's text: the copy, as its frontmatter (empty when the copy has
// none) and its body, or the reason it refuses the note, with the known fix when there is one. The check compares a copy with each part,
// so its fault names the part that differs.

export type NoteConversion =
  | { readonly _tag: 'NoteConverted'; readonly frontmatter: string; readonly body: string }
  | { readonly _tag: 'NoteRefused'; readonly reason: string; readonly fix?: string }

// What a converter knows beside the note: the copy it writes, and every copy of the repository,
// so a link to another copied note can point at that copy.
export type ConverterContext = {
  readonly copy: string
  readonly copies: ReadonlyArray<{ readonly note: string; readonly copy: string }>
}

export type Converter = (note: string, context: ConverterContext) => NoteConversion
