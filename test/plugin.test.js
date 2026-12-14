import assert from 'node:assert/strict'
import { chmodSync, copyFileSync, mkdtempDisposableSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { pathToFileURL } from 'node:url'
import { apply, inject, name } from '../index.js'

const bundled = readFileSync(new URL('../zhiliang-style.md', import.meta.url), 'utf8')

function context() {
  const sections = []
  const errors = []
  const dispose = () => {}
  const ctx = {
    logger: { error: message => errors.push(message) },
    systemPrompt: { section(section) { sections.push(section); return dispose } },
  }
  return { ctx, sections, errors, dispose }
}

async function fixture(t) {
  const dir = mkdtempDisposableSync(join(tmpdir(), 'zhiliang-style-'))
  t.after(() => dir.remove())
  const entry = join(dir.path, 'index.mjs')
  copyFileSync(new URL('../index.js', import.meta.url), entry)
  const plugin = await import(pathToFileURL(entry))
  return { activate: plugin.apply, file: join(dir.path, 'zhiliang-style.md') }
}

test('registers the bundled text literally and returns the section disposer', () => {
  const { ctx, sections, errors, dispose } = context()
  assert.equal(name, 'dsh-zhiliang-style')
  assert.deepEqual(inject, ['systemPrompt'])
  assert.ok(bundled.trim())
  assert.equal(apply(ctx), dispose)
  assert.deepEqual(errors, [])
  assert.deepEqual(sections, [
    { name: 'user:zl-style', order: 10160, text: bundled, interpolate: false },
  ])
})

for (const file of [123, '../outside.md', 'README.md', import.meta.filename]) {
  test(`ignores legacy file option ${file}`, () => {
    const { ctx, sections, errors } = context()
    apply(ctx, { file })
    assert.deepEqual(errors, [])
    assert.equal(sections.length, 1)
    assert.ok(sections[0].text === bundled)
  })
}

test('preserves whitespace and braces and only refreshes on activation', async t => {
  const { activate, file } = await fixture(t)
  const { ctx, sections, errors } = context()
  const original = '  {{unknown}} / {{ malformed }}\n\t'
  writeFileSync(file, original)
  activate(ctx)
  writeFileSync(file, 'changed')
  assert.equal(sections[0].text, original)
  activate(ctx)
  assert.equal(sections[1].text, 'changed')
  assert.deepEqual(errors, [])
})

for (const [label, prepare, reason] of [
  ['missing', () => {}, /ENOENT/],
  ['empty', file => writeFileSync(file, ''), /empty/],
  ['blank', file => writeFileSync(file, ' \n\t'), /empty/],
  ['symlink', file => symlinkSync(import.meta.filename, file), /regular file|ELOOP/],
  ['unreadable', file => { writeFileSync(file, 'private'); chmodSync(file, 0) }, /EACCES/],
]) {
  test(`${label} prompt logs once and skips registration`, async t => {
    if (label === 'unreadable' && (process.platform === 'win32' || process.getuid?.() === 0)) return t.skip()
    if (label === 'symlink' && process.platform === 'win32') return t.skip()
    const { activate, file } = await fixture(t)
    prepare(file)
    const { ctx, sections, errors } = context()
    assert.equal(activate(ctx, { file: import.meta.filename }), undefined)
    assert.equal(sections.length, 0)
    assert.equal(errors.length, 1)
    assert.ok(errors[0].includes(file))
    assert.match(errors[0], reason)
  })
}
