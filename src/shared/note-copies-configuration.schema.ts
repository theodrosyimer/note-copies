// src/shared/note-copies-configuration.schema.ts
//
// The shape of a repository's `note-copies.config.ts`, checked when the file is read: its copies,
// at least one, each naming its note (a path from the vault's folder), its copy (a path from the
// repository's root) and its converter, and the sync command the faults name, by default the
// package's own. Every object is strict, so a key the configuration does not declare is refused.

import { z } from 'zod'

import type { Converter } from '#/shared/note-conversion'

export const CONFIGURATION_FILE = 'note-copies.config.ts'

export const DEFAULT_SYNC_COMMAND = 'pnpm exec note-copies sync'

const noteCopySchema = z.strictObject({
  note: z.string().min(1),
  copy: z.string().min(1),
  converter: z.custom<Converter>((value) => typeof value === 'function', {
    message: 'is not a converter, give one the package exports, such as convertToClaudeCodeRule',
  }),
})

export const noteCopiesConfigurationSchema = z.strictObject({
  syncCommand: z.string().min(1).default(DEFAULT_SYNC_COMMAND),
  copies: z.array(noteCopySchema).min(1, { message: 'lists no copy, give at least one' }),
})

export type NoteCopy = z.infer<typeof noteCopySchema>

export type NoteCopiesConfiguration = z.infer<typeof noteCopiesConfigurationSchema>

export type NoteCopiesConfigurationInput = z.input<typeof noteCopiesConfigurationSchema>
