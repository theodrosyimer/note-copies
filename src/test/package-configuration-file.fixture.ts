// src/test/package-configuration-file.fixture.ts
//
// A repository's `note-copies.config.ts` as a repository writes it: it imports `defineNoteCopies`
// and the converters from `@thyi/note-copies`, and lists each copy through one of them, the
// Claude Code rule converter unless the copy names another. It is the call the package is designed
// for, kept here as its example.

type PackageConverter = 'convertToClaudeCodeRule' | 'convertToRepositoryPage'

export const createPackageConfigurationFileFixture = (
  copies: ReadonlyArray<{
    readonly note: string
    readonly copy: string
    readonly converter?: PackageConverter
  }>,
): string =>
  [
    "import { convertToClaudeCodeRule, convertToRepositoryPage, defineNoteCopies } from '@thyi/note-copies'",
    '',
    'export default defineNoteCopies({',
    '  copies: [',
    ...copies.map(
      ({ note, copy, converter = 'convertToClaudeCodeRule' }) =>
        `    { note: ${JSON.stringify(note)}, copy: ${JSON.stringify(copy)}, converter: ${converter} },`,
    ),
    '  ],',
    '})',
    '',
  ].join('\n')
