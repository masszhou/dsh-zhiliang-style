import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'

const root = new URL('../', import.meta.url)
const output = new URL('index.json', root)
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' })
const commit = git('rev-parse', 'HEAD').trim()
const fromCommit = path => git('show', `${commit}:${path}`)
const pkg = JSON.parse(fromCommit('package.json'))
const meta = lang => JSON.parse(fromCommit(`locale/${lang}.json`)).meta
const en = meta('en')
const zh = meta('zh')
const url = pkg.repository.url.replace(/^git\+/, '')
const version = {
  version: pkg.version,
  publishTimestamp: Number(git('show', '-s', '--format=%ct', commit)),
  source: { type: 'git', url, commit },
  engines: { dsh: pkg.engines.dsh },
}

if (existsSync(output)) {
  const previous = JSON.parse(readFileSync(output, 'utf8')).plugins[0].versions[0]
  if (previous.version === version.version && previous.source.commit !== commit) {
    throw new Error('Bump the package version and commit the release before refreshing the index')
  }
}

const index = {
  format: 1,
  title: 'Zhiliang Style',
  plugins: [{
    name: pkg.name,
    title: { en: en.title, zh: zh.title },
    description: { en: en.description, zh: zh.description },
    homepage: pkg.homepage,
    repository: { url: pkg.homepage },
    icon: 'data:image/svg+xml;base64,' + Buffer.from(fromCommit('icon.svg')).toString('base64'),
    versions: [version],
  }],
}

writeFileSync(output, JSON.stringify(index, null, 2) + '\n')
