// src/slices/read-configuration/read-configuration.ts
//
// The repository's configuration: the default export of `note-copies.config.ts` at its root,
// imported as Node imports any module, then checked against its schema and against the rules no
// schema states — a copy listed once, every copy inside the repository and every note inside the
// vault, so neither the check nor the sync reads or writes anywhere else.

import { existsSync, statSync } from 'node:fs'
import { isAbsolute, join, normalize, sep } from 'node:path'
import { pathToFileURL } from 'node:url'

import { z } from 'zod'

import type { NoteCopiesConfiguration } from '#/shared/note-copies-configuration.schema'
import {
  CONFIGURATION_FILE,
  noteCopiesConfigurationSchema,
} from '#/shared/note-copies-configuration.schema'

export type ConfigurationRead =
  | { readonly _tag: 'ConfigurationRead'; readonly configuration: NoteCopiesConfiguration }
  | {
      readonly _tag: 'ConfigurationRefused'
      readonly problem: string
      /** The known fix, when there is one. */
      readonly fix?: string
    }

/** What is wrong with a configuration, and its known fix. */
type Refusal = { readonly problem: string; readonly fix?: string }

const refuse = (refusal: Refusal): ConfigurationRead => ({
  _tag: 'ConfigurationRefused',
  ...refusal,
})

const describeIssues = (issues: ReadonlyArray<z.core.$ZodIssue>): string =>
  issues
    .map(({ path, message }) =>
      path.length === 0 ? message : `${path.map(String).join('.')}: ${message}`,
    )
    .join('; ')

const isInsideFolder = (path: string): boolean =>
  !isAbsolute(path) && normalize(path).split(sep)[0] !== '..'

const isFolderPath = (root: string, copy: string): boolean =>
  copy.endsWith('/') ||
  statSync(join(root, copy), { throwIfNoEntry: false })?.isDirectory() === true

const findRuleBroken = (root: string, configuration: NoteCopiesConfiguration): Refusal | null => {
  const copies = configuration.copies.map(({ copy }) => normalize(copy))
  const twice = copies.find((copy, index) => copies.indexOf(copy) !== index)

  if (twice !== undefined)
    return { problem: `${CONFIGURATION_FILE} lists the copy ${twice} twice`, fix: 'keep one entry' }

  const outsideRepository = configuration.copies.find(({ copy }) => !isInsideFolder(copy))

  if (outsideRepository !== undefined)
    return {
      problem: `${CONFIGURATION_FILE} names the copy ${outsideRepository.copy} outside the repository`,
      fix: "give a path from the repository's root",
    }

  const folder = configuration.copies.find(({ copy }) => isFolderPath(root, copy))

  if (folder !== undefined)
    return {
      problem: `${CONFIGURATION_FILE} names the copy ${folder.copy} as a folder`,
      fix: 'give the path of a file',
    }

  const outsideVault = configuration.copies.find(({ note }) => !isInsideFolder(note))

  if (outsideVault !== undefined)
    return {
      problem: `${CONFIGURATION_FILE} names the note ${outsideVault.note} outside the vault`,
      fix: "give a path from the vault's folder",
    }

  return null
}

/**
 * An imported module's default export, which may be absent, its other exports stripped: a strict
 * object, so the `default` field is what carries the export (a loose one passes it through
 * unnamed, and its field would pin nothing).
 */
const importedModuleSchema = z.object({ default: z.unknown().optional() })

const importDefault = async (path: string): Promise<{ readonly exported: unknown } | string> => {
  try {
    const module = importedModuleSchema.parse(await import(pathToFileURL(path).href))

    return { exported: module.default }
  } catch (caught: unknown) {
    return String(caught)
  }
}

export const readConfiguration = async (root: string): Promise<ConfigurationRead> => {
  const path = join(root, CONFIGURATION_FILE)

  if (!existsSync(path))
    return refuse({
      problem: `${CONFIGURATION_FILE} is missing from the repository's root`,
      fix: 'write it there, its default export defineNoteCopies({ copies: [...] })',
    })

  const imported = await importDefault(path)

  if (typeof imported === 'string')
    return refuse({ problem: `${CONFIGURATION_FILE} cannot be loaded: ${imported}` })

  const parsed = noteCopiesConfigurationSchema.safeParse(imported.exported)

  if (!parsed.success)
    return refuse({
      problem: `${CONFIGURATION_FILE} is invalid: ${describeIssues(parsed.error.issues)}`,
    })

  const broken = findRuleBroken(root, parsed.data)

  if (broken !== null) return refuse(broken)

  return { _tag: 'ConfigurationRead', configuration: parsed.data }
}
