import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { type Group, type Catalog } from '../src/catalog.ts'
import { compose, defaults, match, compact4, addresses } from '../src/engine.ts'
import { parseSelection, query } from '../src/selection.ts'
import { compare } from '../src/guard.ts'
import { locations } from '../src/locations.ts'
import { staticFile } from '../src/paths.ts'
import { decode } from '../src/dat.ts'
const iran: Catalog = JSON.parse(gunzipSync(readFileSync('data/ir.json.gz')).toString())
const example: Group = {
  id: 'geosite:example',
  title: 'Example',
  section: 'Test',
  provider: 'Test',
  suffix: ['.ir', 'example.org', 'api.example.org', 'example.org', 'bank.example.ir'],
  exact: ['a.example.net', 'example.net'],
  ip: ['192.0.2.0/24', '192.0.2.42/32', '2001:db8::/32'],
  skipped: 1,
}
test('collapse only after filtering TLDs and ambiguous full matches', () => {
  const a = compose([example])
  assert.equal(a.text, 'bank.example.ir\nexample.org\na.example.net\n192.0.2.0/24\n')
  assert.equal(a.removed, 3)
  assert.equal(a.omitted, 4)
})
test('order and duplicate switch', () => {
  const a = compose([example], { ...defaults, dedupe: false, ipsFirst: true })
  assert.ok(a.text.startsWith('192.0.2.0/24\n192.0.2.42\n'))
  assert.equal(a.removed, 0)
  assert.equal(compose([example], { ...defaults, target: 'parent' }).ips, 0)
})
test('CIDR pruning preserves holes and coverage', () => {
  const values = ['1.1.1.1/32', '1.1.1.0/24', '1.1.4.0/24']
  assert.deepEqual(compact4(values), values.slice(1))
  assert.equal(addresses(values), 512)
})
test('source matching respects labels, exact names and address boundaries', () => {
  assert.ok(match(example, 'api.example.org'))
  assert.ok(!match(example, 'badexample.org'))
  assert.ok(!match(example, 'www.a.example.net'))
  assert.ok(match(example, '192.0.2.255'))
  assert.ok(!match(example, '192.0.3.0'))
  assert.ok(match(example, '2001:db8::2'))
})
test('example URL round trips and maps to a static file', () => {
  const a = parseSelection(
    new URLSearchParams('geoip-ir&geosite-ir&sort=ip-first&non-repetitive'),
    iran,
  )
  assert.equal(a.picked.size, 2)
  assert.ok(a.opts.ipsFirst && a.opts.dedupe)
  assert.deepEqual(parseSelection(new URLSearchParams(query(iran, a.picked, a.opts)), iran), a)
  const groups = iran.groups.filter((g) => a.picked.has(g.id))
  assert.equal(staticFile('ir', groups, 17, a.opts), 'v1/glinet/ir/iran-core-ip-first.txt')
  assert.equal(staticFile('ir', groups, 17, { ...a.opts, dedupe: false }), '')
})
test('empty and unknown selections do not silently expand', () => {
  assert.equal(parseSelection(new URLSearchParams('set=missing'), iran).picked.size, 0)
  assert.equal(
    parseSelection(new URLSearchParams(query(iran, new Set(), defaults)), iran).picked.size,
    0,
  )
})
test('no comments or duplicate lines in merged Iran file', () => {
  const a = compose(iran.groups),
    values = a.text.trimEnd().split('\n')
  assert.ok(iran.groups.length >= 17 && a.count > 10000 && a.ips > 1000)
  assert.equal(values.length, new Set(values).size)
  assert.ok(values.every((v) => v.includes('.') && !/[#:*\s]/.test(v)))
  assert.ok(values.includes('bankmellat.ir'))
})
test('engine exports keep IP and domain matches separate', () => {
  const rules = JSON.parse(compose([example], { ...defaults, target: 'xray' }).text).routing.rules
  assert.equal(rules.length, 2)
  assert.ok(!rules[0].ip && rules[1].ip)
  const sb = JSON.parse(compose([example], { ...defaults, target: 'sing' }).text)
  assert.ok(sb.rules[0].domain_suffix.includes('.ir'))
  assert.match(
    compose([example], { ...defaults, target: 'hy' }).text,
    /direct\(suffix:example.org\)/,
  )
})
test('reject corrupt binary input', () => {
  assert.throws(() => decode(Buffer.from('<html>'), false))
  assert.throws(() => decode(Buffer.from([10, 4, 10]), true))
})
test('guard stops deleted files and IP expansion', () => {
  const s = { sha256: '', coverage: 100, count: 100, removed: 0, omitted: 0 }
  assert.throws(() => compare({ a: s }, {}))
  assert.throws(() => compare({ a: s }, { a: { ...s, coverage: 190 } }))
})
test('location metadata whitelist drops unrelated fields', () => {
  const data = locations({
    data: [
      {
        country_code: 'FR',
        name: 'France',
        token: 'secret',
        groups: [{ city: 'Paris', nodes: [{}] }],
      },
    ],
  })
  assert.deepEqual(data, [{ country: 'FR', name: 'France', cities: ['Paris'] }])
})
test('public mirror rejects unknown account fields', async () => {
  const { publicDirectory } = await import('../src/locations.ts')
  assert.throws(() => publicDirectory(Buffer.from('{"data":[{"token":"private"}]}')))
})
test('annotated export preserves counts, IP ordering and first-owner attribution', () => {
  const b = { ...example, id: 'geosite:b', suffix: ['example.org', 'other.com'], ip: [], exact: [] }
  for (const dedupe of [false, true])
    for (const ipsFirst of [false, true]) {
      const opts = { ...defaults, comments: true, dedupe, ipsFirst }
      const result = compose([example, b], opts)
      const items = result.text
        .trim()
        .split('\n')
        .filter((s) => !s.startsWith('#'))
      assert.equal(items.length, result.count)
      assert.equal(items[0].startsWith('192.'), ipsFirst)
      assert.equal(items.filter((s) => s === 'example.org').length, dedupe ? 1 : 3)
      assert.ok(result.text.includes('# geosite:b'))
      assert.ok(!staticFile('ir', [example], 1, opts))
    }
})
test('world includes global and local service tags', async () => {
  const c: Catalog = JSON.parse(gunzipSync(readFileSync('data/world.json.gz')).toString())
  const { topic, region } = await import('../src/topics.ts')
  for (const id of ['geosite:meta', 'geoip:twitter', 'geosite:category-social-media-ir']) {
    const g = c.groups.find((g) => g.id === id)!
    assert.equal(topic(g), 'Social')
    assert.equal(region(g), id.endsWith('-ir') ? 'ir' : 'global')
  }
})
