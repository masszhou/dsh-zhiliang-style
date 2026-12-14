import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { pathToFileURL } from 'node:url'
import * as plugin from '../index.js'

const checkout = process.env.DSH_CHECKOUT

test('Cordis applies the style once, respects complete prompts and cleans up', {
  skip: !checkout && 'Set DSH_CHECKOUT to a built DSH Privacy Fork checkout',
}, async t => {
  const root = resolve(checkout, 'packages/core/system-prompt')
  const require = createRequire(resolve(root, 'package.json'))
  const load = name => import(pathToFileURL(require.resolve('@deepseek-ai/' + name)))
  const { Context } = await load('cordis')
  const { default: SessionProjections } = await load('dsh-session-projection')
  const { default: SystemPrompt, renderPrompt } = await load('dsh-system-prompt')
  const { createScope, scopeOf } = await load('dsh-scope')

  const ctx = new Context()
  t.after(() => ctx.fiber.dispose())
  await ctx.plugin(SessionProjections)
  await ctx.plugin(SystemPrompt)
  const baseline = await ctx.systemPrompt.assemble()
  const fiber = ctx.plugin(plugin, { file: 42 })
  await fiber
  let child
  await ctx.plugin({
    inject: ['systemPrompt'],
    apply(inner) { child = createScope(inner, { name: 'child' }) },
  })
  const scope = scopeOf(child.ctx)
  assert.ok(scope)
  const text = readFileSync(new URL('../zhiliang-style.md', import.meta.url), 'utf8')
  for (const options of [{}, {}, { scope }]) {
    const assembly = await ctx.systemPrompt.assemble(options)
    const style = assembly.sections.filter(s => s.name === 'user:zl-style')
    assert.equal(style.length, 1)
    assert.equal(style[0].text, text)
    assert.equal(style[0].interpolate, false)
    assert.ok(renderPrompt(assembly).includes(text.trim()))
  }

  child.ctx.systemPrompt.section({ name: 'only', order: 1, text: 'Only this.', complete: true })
  assert.equal(renderPrompt(await ctx.systemPrompt.assemble({ scope })), 'Only this.')
  await child.dispose()
  await fiber.dispose()
  assert.deepEqual((await ctx.systemPrompt.assemble()).sections, baseline.sections)
})
