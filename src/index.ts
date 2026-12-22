// src/index.ts
//
// The package's one entry, `.`: what a repository's `note-copies.config.ts` imports — the helper
// that types its configuration and the converters a copy can name. `getContractJsonSchemas` gives its
// contract as data, which `pnpm contract:record` records.

export { convertToClaudeCodeRule } from '#/slices/convert-note-to-claude-code-rule/convert-note-to-claude-code-rule'
export { convertToRepositoryPage } from '#/slices/convert-note-to-repository-page/convert-note-to-repository-page'
export { getContractJsonSchemas } from '#/contracts/get-contract-json-schemas'
export { defineNoteCopies } from '#/shared/define-note-copies'
export type { Converter, ConverterContext, NoteConversion } from '#/shared/note-conversion'
export type { NoteCopiesConfigurationInput } from '#/shared/note-copies-configuration.schema'
