import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { pathToFileURL } from 'node:url'

const read = file => JSON.parse(readFileSync(new URL('../' + file, import.meta.url), 'utf8'))
const pkg = read('package.json')
const index = read('index.json')
const checkout = process.env.DSH_CHECKOUT

test('the Discover listing pins the release from this repository', () => {
  assert.equal(index.plugins.length, 1)
  const [plugin] = index.plugins
  assert.equal(plugin.name, pkg.name)
  const [release] = plugin.versions
  assert.equal(release.version, pkg.version)
  assert.equal(release.engines.dsh, pkg.engines.dsh)
  assert.equal(release.source.type, 'git')
  assert.equal('git+' + release.source.url, pkg.repository.url)
  assert.match(release.source.commit, /^[a-f0-9]{40}$/)
})

test('DSH accepts the index and resolves a compatible pinned Git target', {
  skip: !checkout && 'Set DSH_CHECKOUT to a built DSH Privacy Fork checkout',
}, async () => {
  const load = path => import(pathToFileURL(resolve(checkout, 'packages', path, 'lib/index.js')))
  const { parseMarketIndex, marketInstallTarget } = await load('util/plugin-market-index')
  const { pinnedGitOrigin } = await load('boot/plugin-manager')
  const { evaluatePluginCompatibility, getDshRuntimeVersion } = await load('boot/app-boot')
  const [plugin] = parseMarketIndex(index, pkg.repository.url).plugins
  const [release] = plugin.versions
  const { spec } = marketInstallTarget(plugin.name, release)
  assert.equal(spec, pkg.repository.url + '#' + release.source.commit)
  const previous = 'github:masszhou/dsh-zhiliang-style#09a9e6b1002f993a2913e885daaf6b70bccb32fb'
  assert.ok(pinnedGitOrigin(spec))
  assert.equal(pinnedGitOrigin(spec), pinnedGitOrigin(previous))
  assert.equal(evaluatePluginCompatibility(pkg, {}, getDshRuntimeVersion()), undefined)
})
