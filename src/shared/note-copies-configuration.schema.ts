// src/shared/note-copies-configuration.schema.ts
//
// The shape of a repository's `note-copies.config.ts`, checked when the file is read: its copies,
// at least one, each naming its note (a path from the vault's folder), its copy (a path from the
// repository's root) and its converter, and the sync command the failures name, by default the
// package's own. Every object is strict, so a key the configuration does not declare is refused.

import { z } from 'zod'

import type { Converter } from '#/shared/note-conversion'

export const CONFIGURATION_FILE = 'note-copies.config.ts'

export const DEFAULT_SYNC_COMMAND = 'pnpm exec note-copies copy sync'

const noteCopySchema = z
  .strictObject({
    note: z
      .string()
      .min(1)
      .meta({ description: "The note, by its path from the vault's folder, never outside it." }),
    copy: z
      .string()
      .min(1)
      .meta({
        description:
          "The file the copy is, by its path from the repository's root, never outside it, and listed once.",
      }),
    converter: z
      .custom<Converter>((value) => typeof value === 'function', {
        message:
          'is not a converter, give one the package exports, such as convertToClaudeCodeRule',
      })
      .meta({
        description:
          'What makes the copy from the note: `convertToClaudeCodeRule` or `convertToRepositoryPage`, which the package exports, or a function of the same type, `Converter`.',
      }),
  })
  .meta({ description: 'A note, the copy it gives, and the converter that makes it.' })

export const noteCopiesConfigurationSchema = z
  .strictObject({
    syncCommand: z
      .string()
      .min(1)
      .default(DEFAULT_SYNC_COMMAND)
      .meta({
        description:
          'The command the failures of `copy check` give as their fix: the one the repository runs the sync with.',
      }),
    copies: z
      .array(noteCopySchema)
      .min(1, { message: 'lists no copy, give at least one' })
      .meta({ description: 'The copies of the repository, at least one.' }),
  })
  .meta({
    description:
      "A repository's `note-copies.config.ts`, at its root: what `defineNoteCopies` takes, exported by default.",
  })

export type NoteCopy = z.infer<typeof noteCopySchema>

export type NoteCopiesConfiguration = z.infer<typeof noteCopiesConfigurationSchema>

export type NoteCopiesConfigurationInput = z.input<typeof noteCopiesConfigurationSchema>
