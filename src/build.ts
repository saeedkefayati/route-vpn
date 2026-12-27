import fs from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { createHash } from 'node:crypto'
import { dirname } from 'node:path'
import { build } from 'esbuild'
import { type Info, type Catalog } from './catalog.ts'
import { compose, addresses, defaults } from './engine.ts'
import { iranFile, presets, subscriptions, worldFile, worldPreset } from './paths.ts'
import { compare, type Stat } from './guard.ts'
const read = (p: string) => fs.readFileSync(p, 'utf8')
const meta: Info = JSON.parse(read('data/metadata.json'))
const repo = process.env.GITHUB_REPOSITORY || ''
const mirrors: Record<string, string> = {}
if (repo) {
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) throw Error('Invalid GitHub repo')
  mirrors['GitHub Raw'] = 'https://raw.githubusercontent.com/' + repo + '/dist'
  mirrors.jsDelivr = 'https://cdn.jsdelivr.net/gh/' + repo + '@dist'
}
const url = (s: string | undefined) => {
  if (!s) return ''
  const u = new URL(s)
  if (u.protocol !== 'https:' || u.username || u.password || u.search || u.hash)
    throw Error('Invalid mirror')
  return u.href.replace(/\/$/, '')
}
for (const [label, v] of Object.entries({
  'GitHub Pages': process.env.PAGES_URL,
  Cloudflare: process.env.CF_URL,
  Netlify: process.env.NETLIFY_URL,
  ...JSON.parse(process.env.EXTRA_MIRRORS || '{}'),
})) {
  if (v) mirrors[label] = url(String(v))
}
const info: Info = { ...meta, repo, mirrors }
const out = 'dist/'
fs.rmSync(out, { recursive: true, force: true })
function write(path: string, data: string | Buffer) {
  fs.mkdirSync(dirname(out + path), { recursive: true })
  fs.writeFileSync(out + path, data)
}
const packs: Record<string, string> = {}
const stats: Record<string, Stat> = {}
const digest = (v: string) => createHash('sha256').update(v).digest('hex')
function publish(path: string, { text, count, removed, omitted }: ReturnType<typeof compose>) {
  if (!count || !text.endsWith('\n') || /[#\r \t]/.test(text)) throw Error('Invalid ' + path)
  const lines = text.trimEnd().split('\n')
  if (
    lines.length !== count ||
    new Set(lines).size !== count ||
    lines.some(
      (s) => !s.includes('.') || /[^a-z0-9./-]/.test(s) || s.startsWith('.') || s.endsWith('/0'),
    )
  )
    throw Error('Invalid row ' + path)
  stats[path] = {
    count,
    sha256: digest(text),
    removed,
    omitted,
    coverage: addresses(lines.filter((s) => /^\d+(?:\.\d+){3}(?:\/\d+)?$/.test(s))),
  }
  write(path, text)
}
for (const k of info.countries) {
  const file = fs.readFileSync('data/' + k + '.json.gz')
  packs[k] = file.toString('base64')
  write('catalog/' + k + '.bin', file)
  if (k === 'zz') continue
  const { groups }: Catalog = JSON.parse(gunzipSync(file).toString())
  if (k === 'world') {
    for (const g of groups) {
      const path = worldFile(g),
        part = compose([g])
      if (path && part.count) publish(path, part)
    }
    for (const [name, ids] of Object.entries(subscriptions)) {
      const selected = groups.filter((g) => ids.includes(g.id))
      if (
        !/^[a-z0-9-]+$/.test(name) ||
        name.endsWith('-ip-first') ||
        selected.length !== ids.length ||
        !ids.length
      )
        throw Error('Invalid custom preset ' + name)
      for (const first of [true, false])
        publish(worldPreset(name, first), compose(selected, { ...defaults, ipsFirst: first }))
    }
    continue
  }
  if (k === 'ir') {
    for (const g of groups) publish(iranFile(g), compose([g]))
    const full = compose(groups)
    for (const [key, ids] of Object.entries(presets)) {
      if (
        !/^[a-z0-9-]+$/.test(key) ||
        ['full-iran', 'parental'].includes(key) ||
        key.startsWith('geo') ||
        key.endsWith('-ip-first')
      )
        throw Error('Reserved or invalid preset name')
      const part = groups.filter((g) => ids.includes(g.id))
      if (part.length !== ids.length) throw Error('Missing preset groups')
      for (const first of [true, false])
        publish(
          'v1/glinet/ir/' + key + (first ? '-ip-first' : '') + '.txt',
          compose(part, { ...defaults, ipsFirst: first }),
        )
    }
    publish('v1/glinet/ir/full-iran.txt', full)
    write('v1/glinet/ir/full iran.txt', full.text)
    stats['v1/glinet/ir/full iran.txt'] = stats['v1/glinet/ir/full-iran.txt']
    publish('v1/glinet/ir/full-iran-ip-first.txt', compose(groups, { ...defaults, ipsFirst: true }))
    publish('v1/glinet/ir/parental.txt', compose(groups, { ...defaults, target: 'parent' }))
    for (const target of ['xray', 'sing', 'hy'] as const)
      write(
        'v1/' + target + '/ir/full-iran.' + (target === 'hy' ? 'txt' : 'json'),
        compose(groups, { ...defaults, target }).text,
      )
    console.log(stats['v1/glinet/ir/full-iran.txt'])
  } else {
    const rules = compose(groups)
    if (rules.count) publish('v1/glinet/' + k + '/geoip-' + k + '.txt', rules)
  }
}
const previous = process.env.PREVIOUS_MANIFEST
if (previous) {
  const last = JSON.parse(read(previous))
  if (JSON.stringify(last.origins) === JSON.stringify(info.origins)) info.date = last.date
}
if (previous && process.env.REVIEWED_CHANGE !== 'true')
  compare(JSON.parse(read(previous)).files, stats)
write('manifest.json', JSON.stringify({ ...info, files: stats }, null, 2))
write(
  'SHA256SUMS',
  Object.entries(stats)
    .map(([k, v]) => v.sha256 + '  ' + k)
    .join('\n') + '\n',
)
if (info.locations) write('locations.json', read('data/locations.json'))
const raw = fs.existsSync('data/windscribe-serverlist.json')
  ? read('data/windscribe-serverlist.json')
  : ''
if (raw) write('windscribe-serverlist.json', raw)
const js = async (entry: string) =>
  (
    await build({
      entryPoints: [entry],
      bundle: true,
      format: 'iife',
      platform: 'browser',
      write: false,
      minify: true,
      target: 'es2022',
    })
  ).outputFiles[0].text
const app = await js('web/app.ts')
const font = fs
  .readFileSync('node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2')
  .toString('base64')
const shell = read('web/index.html').replace('/*STYLE*/', () =>
  read('web/style.css').replace('FONT_DATA', font),
)
const notices =
  read('NOTICE.txt') +
  ['lucide', '@fontsource-variable/inter', 'ipaddr.js', 'tldts', 'tldts-core', 'fflate']
    .map((n) => '\n' + n + '\n' + read('node_modules/' + n + '/LICENSE'))
    .join('\n')
const page = (offline: boolean) =>
  shell.replace(
    '/*APP*/',
    () =>
      'window.__atlas=' +
      JSON.stringify({
        info,
        raw,
        notices: offline ? notices : undefined,
        locations: info.locations ? JSON.parse(read('data/locations.json')) : [],
        packs: offline ? packs : { ir: packs.ir },
        offline,
      }).replaceAll('<', '\\u003c') +
      ';' +
      app.replace(/<\/script/gi, '<\\/script'),
  )
write('index.html', page(false))
write('atlas-offline.html', page(true))
write('.nojekyll', '')
write('NOTICE.txt', notices)
