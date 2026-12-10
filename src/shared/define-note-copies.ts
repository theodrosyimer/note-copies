// src/shared/define-note-copies.ts
//
// What a repository's `note-copies.config.ts` exports by default: its configuration, given back
// unchanged, so the editor checks it against the configuration's type while it is written. The
// command checks it again against the schema when it reads the file.

import type { NoteCopiesConfigurationInput } from '#/shared/note-copies-configuration.schema'

export const defineNoteCopies = (
  configuration: NoteCopiesConfigurationInput,
): NoteCopiesConfigurationInput => configuration
