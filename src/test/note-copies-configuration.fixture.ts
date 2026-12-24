// src/test/note-copies-configuration.fixture.ts
//
// A configuration as `note-copies.config.ts` gives it once read: by default two copies,
// the linked note's and the second note's, each through the Claude Code rule converter, and the
// package's own sync command. It goes through the configuration's schema, so it
// holds what reading a file would hold.

import type {
  NoteCopiesConfiguration,
  NoteCopiesConfigurationInput,
} from '#/shared/note-copies-configuration.schema'
import { noteCopiesConfigurationSchema } from '#/shared/note-copies-configuration.schema'
import { convertToClaudeCodeRule } from '#/slices/convert-note-to-claude-code-rule/convert-note-to-claude-code-rule'
import { LINKED_COPY, LINKED_NOTE, SECOND_COPY, SECOND_NOTE } from '#/test/note.fixture'

export const createNoteCopiesConfigurationFixture = (
  overrides: Partial<NoteCopiesConfigurationInput> = {},
): NoteCopiesConfiguration =>
  noteCopiesConfigurationSchema.parse({
    copies: [
      { note: LINKED_NOTE, copy: LINKED_COPY, converter: convertToClaudeCodeRule },
      { note: SECOND_NOTE, copy: SECOND_COPY, converter: convertToClaudeCodeRule },
    ],
    ...overrides,
  })
