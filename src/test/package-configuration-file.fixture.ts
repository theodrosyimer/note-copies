// src/test/package-configuration-file.fixture.ts
//
// A repository's `note-copies.config.ts` as a repository writes it: it imports `defineNoteCopies`
// and `convertToClaudeCodeRule` from `@thyi/note-copies`, and lists each copy through that
// converter. It is the call the package is designed for, kept here as its example.

export const createPackageConfigurationFileFixture = (
  copies: ReadonlyArray<{ readonly note: string; readonly copy: string }>,
): string =>
  [
    "import { convertToClaudeCodeRule, defineNoteCopies } from '@thyi/note-copies'",
    '',
    'export default defineNoteCopies({',
    '  copies: [',
    ...copies.map(
      ({ note, copy }) =>
        `    { note: ${JSON.stringify(note)}, copy: ${JSON.stringify(copy)}, converter: convertToClaudeCodeRule },`,
    ),
    '  ],',
    '})',
    '',
  ].join('\n')
