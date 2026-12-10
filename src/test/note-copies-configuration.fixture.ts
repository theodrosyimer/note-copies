// src/test/note-copies-configuration.fixture.ts
//
// A configuration as `note-copies.config.ts` gives it once read: by default two of claude-code's
// copies, the code-architecture rule and the naming rule, each through the Claude Code rule
// converter, and the package's own sync command. It goes through the configuration's schema, so it
// holds what reading a file would hold.

import type {
  NoteCopiesConfiguration,
  NoteCopiesConfigurationInput,
} from '#/shared/note-copies-configuration.schema'
import { noteCopiesConfigurationSchema } from '#/shared/note-copies-configuration.schema'
import { convertToClaudeCodeRule } from '#/slices/convert-note-to-claude-code-rule/convert-note-to-claude-code-rule'
import {
  CODE_ARCHITECTURE_COPY,
  CODE_ARCHITECTURE_NOTE,
  NAMING_COPY,
  NAMING_NOTE,
} from '#/test/note.fixture'

export const createNoteCopiesConfigurationFixture = (
  overrides: Partial<NoteCopiesConfigurationInput> = {},
): NoteCopiesConfiguration =>
  noteCopiesConfigurationSchema.parse({
    copies: [
      {
        note: CODE_ARCHITECTURE_NOTE,
        copy: CODE_ARCHITECTURE_COPY,
        converter: convertToClaudeCodeRule,
      },
      { note: NAMING_NOTE, copy: NAMING_COPY, converter: convertToClaudeCodeRule },
    ],
    ...overrides,
  })
