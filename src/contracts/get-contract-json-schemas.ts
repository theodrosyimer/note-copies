// src/contracts/get-contract-json-schemas.ts
//
// The contract in a form any language reads: the command line's words, the configuration a
// repository writes, the converters it can name, and the variables both commands read, each as plain
// data. The contract reference, docs/contract-reference.md, is generated from this record alone.

import { z } from 'zod'

import { COMMAND_LINE } from '#/contracts/command-line'
import { noteCopiesConfigurationSchema } from '#/shared/note-copies-configuration.schema'

const CONVERTERS = {
  convertToClaudeCodeRule:
    "A Claude Code rule: the note's body under a frontmatter holding only `paths:`, made from the note's `claude-code-paths:`, and no frontmatter when the note has no such key.",
  convertToRepositoryPage:
    "A page of the repository: the note's body without its frontmatter, a `[[wiki-link]]` to a note the repository copies made a relative link to that copy, one to any other note its file name as plain text.",
}

const ENVIRONMENT_VARIABLES = {
  NOTES_VAULT: "The vault's folder, absolute or starting with `~/`. Without it, `~/Dropbox/notes`.",
  ALLOW_MISSING_NOTES_VAULT:
    '`1`, and no other value, lets `copy check` pass on a machine without the vault, saying it checked nothing.',
}

export const getContractJsonSchemas = () => ({
  commandLine: COMMAND_LINE,
  // A converter is a function, which JSON Schema cannot say: its description says it
  configuration: z.toJSONSchema(noteCopiesConfigurationSchema, {
    io: 'input',
    unrepresentable: 'any',
  }),
  converters: CONVERTERS,
  environmentVariables: ENVIRONMENT_VARIABLES,
})
