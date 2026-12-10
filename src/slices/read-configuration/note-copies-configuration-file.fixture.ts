// src/slices/read-configuration/note-copies-configuration-file.fixture.ts
//
// The text of a repository's `note-copies.config.ts`. Its converter is written inline, so the file
// imports nothing and loads in any scratch folder: it upper-cases the note, which tells it apart
// from every converter the package exports.

export const UPPER_CASE_CONVERTER =
  "(note: string) => ({ _tag: 'NoteConverted' as const, frontmatter: '', body: note.toUpperCase() })"

export type ConfigurationFileCopy = {
  readonly note: string
  readonly copy: string
  readonly converter?: string
  readonly extraKey?: string
}

const writeCopy = ({
  note,
  copy,
  converter = UPPER_CASE_CONVERTER,
  extraKey,
}: ConfigurationFileCopy) =>
  `    { note: ${JSON.stringify(note)}, copy: ${JSON.stringify(copy)}, converter: ${converter}${
    extraKey === undefined ? '' : `, ${extraKey}`
  } },`

export const createConfigurationFileFixture = ({
  copies,
  syncCommand,
}: {
  readonly copies: ReadonlyArray<ConfigurationFileCopy>
  readonly syncCommand?: string
}): string =>
  [
    'export default {',
    ...(syncCommand === undefined ? [] : [`  syncCommand: ${JSON.stringify(syncCommand)},`]),
    '  copies: [',
    ...copies.map(writeCopy),
    '  ],',
    '}',
    '',
  ].join('\n')
