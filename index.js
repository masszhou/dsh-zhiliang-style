import { constants, lstatSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

export const name = 'dsh-zhiliang-style'
export const inject = ['systemPrompt']

const file = fileURLToPath(new URL('./zhiliang-style.md', import.meta.url))

export function apply(ctx) {
  let text
  try {
    if (!lstatSync(file).isFile()) throw new Error('expected a regular file')
    text = readFileSync(file, {
      encoding: 'utf8',
      flag: constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0),
    })
    if (!text.trim()) throw new Error('prompt file is empty or contains only whitespace')
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error)
    ctx.logger.error(`${name}: cannot load prompt ${JSON.stringify(file)}: ${reason}; section user:zl-style not registered`)
    return
  }

  return ctx.systemPrompt.section({
    name: 'user:zl-style',
    order: 10160,
    text,
    interpolate: false,
  })
}
