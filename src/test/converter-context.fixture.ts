// src/test/converter-context.fixture.ts
//
// What a converter is given beside the note: by default the copy `other/linked.md` in a
// repository that copies nothing else.

import type { ConverterContext } from '#/shared/note-conversion'
import { LINKED_COPY, LINKED_NOTE } from '#/test/note.fixture'

export const createConverterContextFixture = (
  overrides: Partial<ConverterContext> = {},
): ConverterContext => ({
  copy: LINKED_COPY,
  copies: [{ note: LINKED_NOTE, copy: LINKED_COPY }],
  ...overrides,
})
