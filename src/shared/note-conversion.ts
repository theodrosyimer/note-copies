// src/shared/note-conversion.ts
//
// What a converter gives from a note's text: the copy, as its frontmatter (empty when the copy has
// none) and its body, or the reason it refuses the note. The check compares a copy with each part,
// so its fault names the part that differs.

export type NoteConversion =
  | { readonly _tag: 'NoteConverted'; readonly frontmatter: string; readonly body: string }
  | { readonly _tag: 'NoteRefused'; readonly reason: string }

export type Converter = (note: string) => NoteConversion
