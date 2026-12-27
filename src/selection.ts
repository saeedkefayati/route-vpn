import { defaults, formats, type Options } from './engine.ts'
import { slug, type Catalog } from './catalog.ts'
export function parseSelection(params: URLSearchParams, c: Catalog) {
  const keys = params
    .getAll('set')
    .concat([...params.keys()].filter((x) => /^geo(ip|site)-/.test(x)))
  const groups = keys.length
    ? c.groups.filter((g) => keys.includes(slug(g.id)) || keys.includes(g.id))
    : params.has('empty') || c.country === 'world'
      ? []
      : c.groups
  const target = params.get('format') || 'vpn'
  const opts: Options = {
    target: Object.hasOwn(formats, target) ? (target as Options['target']) : defaults.target,
    dedupe: params.get('non-repetitive') !== '0',
    ...(params.get('comments') === '1' ? { comments: true } : {}),
    ipsFirst: params.get('sort') === 'ip-first',
  }
  return {
    picked: new Set(groups.map((g) => g.id)),
    opts,
    unknown: keys.length !== 0 && new Set(keys).size !== groups.length,
  }
}
export function query(c: Catalog, picked: Set<string>, opts: Options) {
  const p = new URLSearchParams({ country: c.country })
  if (!picked.size) p.set('empty', '1')
  else if (c.country === 'world' || picked.size !== c.groups.length)
    for (const g of c.groups) if (picked.has(g.id)) p.append('set', slug(g.id))
  if (opts.target !== 'vpn') p.set('format', opts.target)
  p.set('non-repetitive', opts.dedupe ? '1' : '0')
  if (opts.comments) p.set('comments', '1')
  if (opts.ipsFirst) p.set('sort', 'ip-first')
  return p.toString()
}
