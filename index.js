import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export const name = 'dsh-zhiliang-style'
export const inject = ['systemPrompt']

const pluginDirectory = dirname(fileURLToPath(import.meta.url))

/** Read once per activation; relative overrides are anchored to this plugin. */
export function apply(ctx, config = {}) {
  const file = resolve(pluginDirectory, config.file ?? 'zhiliang-style.md')
  let text
  try {
    text = readFileSync(file, 'utf8')
    if (text.trim().length === 0) throw new Error('prompt file is empty or contains only whitespace')
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error)
    ctx.logger.error(`${name}: cannot load prompt ${JSON.stringify(file)}: ${reason}; section user:zl-style not registered`)
    return
  }

  // section() owns a Cordis effect; return its exact disposer, never wrap it.
  return ctx.systemPrompt.section({
    name: 'user:zl-style',
    order: 10160,
    text,
    interpolate: false,
  })
}
