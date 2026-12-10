// src/test/converter-context.fixture.ts
//
// What a converter is given beside the note: by default the copy `rules/code-architecture.md` in a
// repository that copies nothing else.

import type { ConverterContext } from '#/shared/note-conversion'
import { CODE_ARCHITECTURE_COPY, CODE_ARCHITECTURE_NOTE } from '#/test/note.fixture'

export const createConverterContextFixture = (
  overrides: Partial<ConverterContext> = {},
): ConverterContext => ({
  copy: CODE_ARCHITECTURE_COPY,
  copies: [{ note: CODE_ARCHITECTURE_NOTE, copy: CODE_ARCHITECTURE_COPY }],
  ...overrides,
})
