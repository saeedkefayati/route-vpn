import ipaddr from 'ipaddr.js'
import { getDomain } from 'tldts'
import type { Group } from './catalog.ts'

export const formats = {
  vpn: 'GL.iNet · VPN policy',
  parent: 'GL.iNet · Parental control',
  sing: 'sing-box · Source JSON',
  xray: 'Xray · Routing JSON',
  hy: 'Hysteria 2 · Server ACL',
}
export type Options = {
  target: keyof typeof formats
  dedupe: boolean
  ipsFirst: boolean
  comments?: boolean
}
export const defaults: Options = { target: 'vpn', dedupe: true, ipsFirst: false }
export const ext = (t: Options['target']) => (t === 'sing' || t === 'xray' ? 'json' : 'txt')
const root = (s: string) => getDomain(s, { allowPrivateDomains: true })
const rangecache = new Map<string, [number, number]>()
function interval(v: string): [number, number] {
  const cached = rangecache.get(v)
  if (cached) return cached
  const [addr, bits] = v.split('/'),
    start = addr.split('.').reduce((v, x) => v * 256 + Number(x), 0)
  const size = 2 ** (32 - Number(bits ?? 32)),
    base = Math.floor(start / size) * size
  const range: [number, number] = [base, base + size - 1]
  if (rangecache.size < 100000) rangecache.set(v, range)
  return range
}
export function compact4(values: string[]) {
  let end = -1
  return [...values]
    .sort((a, b) => {
      const x = interval(a),
        y = interval(b)
      return x[0] - y[0] || y[1] - x[1]
    })
    .filter((x) => {
      const [, last] = interval(x)
      if (last <= end) return false
      end = last
      return true
    })
}
export function addresses(values: string[]) {
  return compact4(values).reduce((n, x) => {
    const [a, b] = interval(x)
    return n + b - a + 1
  }, 0)
}
const eligibility = new Map<string, string | null>()
function glRoot(s: string) {
  if (!eligibility.has(s)) eligibility.set(s, s.startsWith('.') ? null : root(s))
  return eligibility.get(s)
}
export function compose(groups: Group[], opts: Options = defaults) {
  const { target, dedupe, ipsFirst } = opts
  const gl = target === 'vpn' || target === 'parent'
  let suffix = groups.flatMap((x) => x.suffix),
    exact = groups.flatMap((x) => x.exact),
    ips = groups.flatMap((x) => x.ip)
  const total = suffix.length + exact.length + ips.length
  if (gl) {
    suffix = suffix.filter(glRoot)
    exact = exact.filter((s) => glRoot(s) && glRoot(s) !== s)
    ips = target === 'parent' ? [] : ips.filter((x) => !x.includes(':'))
  } else if (target === 'xray' || target === 'hy') suffix = suffix.filter((x) => !x.startsWith('.'))
  const compatible = suffix.length + exact.length + ips.length
  const omitted = total - compatible + groups.reduce((n, g) => n + g.skipped, 0)
  if (dedupe) {
    suffix = [...new Set(suffix)].sort()
    const set = new Set(suffix)
    exact = [...new Set(exact)].filter((s) => !set.has(s)).sort()
    if (gl) {
      const keep = (s: string) => {
        const base = glRoot(s)
        return !base || base === s || !set.has(base)
      }
      suffix = suffix.filter(keep)
      exact = exact.filter(keep)
    }
    ips = compact4(ips.filter((x) => !x.includes(':'))).concat(
      [...new Set(ips.filter((x) => x.includes(':')))].sort(),
    )
  }
  const domains = suffix.length + exact.length,
    count = domains + ips.length
  const ordered = <T>(d: T[], i: T[]) => (ipsFirst ? [...i, ...d] : [...d, ...i])
  let text = ''
  if (count) {
    if (gl)
      text =
        ordered(
          [...suffix, ...exact],
          ips.map((s) => s.replace(/\/32$/, '')),
        ).join('\n') + '\n'
    if (target === 'sing') {
      const d = {
        ...(suffix.length ? { domain_suffix: suffix } : {}),
        ...(exact.length ? { domain: exact } : {}),
      }
      text =
        JSON.stringify(
          {
            version: 3,
            rules: ordered<object>(domains ? [d] : [], ips.length ? [{ ip_cidr: ips }] : []),
          },
          null,
          2,
        ) + '\n'
    }
    if (target === 'xray') {
      const rule = { type: 'field', outboundTag: 'direct' }
      const domain = suffix.map((s) => 'domain:' + s).concat(exact.map((s) => 'full:' + s))
      text =
        JSON.stringify(
          {
            routing: {
              rules: ordered<object>(
                domains ? [{ ...rule, domain }] : [],
                ips.length ? [{ ...rule, ip: ips }] : [],
              ),
            },
          },
          null,
          2,
        ) + '\n'
    }
    if (target === 'hy')
      text =
        ordered(
          [
            ...suffix.map((s) => 'direct(suffix:' + s + ')'),
            ...exact.map((s) => 'direct(' + s + ')'),
          ],
          ips.map((s) => 'direct(' + s + ')'),
        ).join('\n') + '\n'
  }
  if (opts.comments && count && (gl || target === 'hy')) {
    // Attribute each surviving row to its first selected owner, after global pruning.
    const remaining = new Set(text.trimEnd().split('\n'))
    const blocks: string[] = []
    for (const isIP of ipsFirst ? [true, false] : [false, true]) {
      for (const g of groups) {
        if (isIP ? !g.ip.length : !(g.suffix.length + g.exact.length)) continue
        const part = isIP ? { ...g, suffix: [], exact: [] } : { ...g, ip: [] }
        const rows = compose([part], { ...opts, comments: false })
          .text.trimEnd()
          .split('\n')
          .filter((x) => x && (!dedupe || remaining.delete(x)))
        if (rows.length)
          blocks.push(
            '# ' +
              g.id +
              ' | ' +
              g.title +
              ' | ' +
              g.provider +
              ' | ' +
              rows.length +
              ' ' +
              (isIP ? 'IP ranges' : 'domains') +
              '\n' +
              rows.join('\n'),
          )
      }
    }
    if (dedupe && remaining.size) throw Error('Unattributed rules')
    text = blocks.join('\n') + '\n'
  }
  return {
    text,
    count,
    domains,
    ips: ips.length,
    omitted,
    removed: compatible - count,
  }
}
export function match(g: Group, query: string) {
  let q = query.trim().toLowerCase().replace(/\.$/, '')
  if (!q) return ''
  const addr = q.includes(':') || /^\d+(?:\.\d+){3}$/.test(q)
  if (addr && ipaddr.isValid(q)) {
    const ip = ipaddr.parse(q)
    if (ip.kind() === 'ipv4') {
      const n = interval(q)[0]
      return g.ip.find((x) => !x.includes(':') && interval(x)[0] <= n && interval(x)[1] >= n) ?? ''
    }
    return g.ip.find((x) => x.includes(':') && ip.match(ipaddr.parseCIDR(x))) ?? ''
  }
  if (/[^\x00-\x7f]/.test(q))
    try {
      q = new URL('https://' + q).hostname
    } catch {
      return ''
    }
  if (g.exact.includes(q)) return q
  return (
    g.suffix.find((s) => (s.startsWith('.') ? q.endsWith(s) : q === s || q.endsWith('.' + s))) ??
    g.ip.find((s) => q === s) ??
    ''
  )
}

export function references(groups: Group[], ipsFirst: boolean) {
  const values = groups
    .filter((g) => g.id !== 'geoip:ripe-ir')
    .map((g) => (g.provider === 'Bootmortis' ? 'ext:iran.dat:ir' : g.id))
  const domains = values.filter((v) => !v.startsWith('geoip:')),
    ip = values.filter((v) => v.startsWith('geoip:'))
  return (
    (ipsFirst ? [...ip, ...domains] : [...domains, ...ip]).join('\n') + (values.length ? '\n' : '')
  )
}
