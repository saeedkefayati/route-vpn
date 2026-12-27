import presets from '../config/presets.json' with { type: 'json' }
import subscriptions from '../config/subscriptions.json' with { type: 'json' }
export { presets, subscriptions }
export const worldFile = (g: Group) =>
  /^geo(site|ip):[a-z0-9][a-z0-9.!_-]*$/.test(g.id) ? 'v1/glinet/world/' + slug(g.id) + '.txt' : ''
export const worldPreset = (name: string, first: boolean) =>
  'v1/glinet/sets/' + name + (first ? '-ip-first' : '') + '.txt'
import { slug, type Group, type Info } from './catalog.ts'
import type { Options } from './engine.ts'
export const iranFile = (g: Group) => 'v1/glinet/ir/' + slug(g.id) + '.txt'
export function staticFile(country: string, groups: Group[], all: number, opt: Options) {
  if (!opt.dedupe || !groups.length || opt.comments) return ''
  if (country === 'world') {
    if (opt.target !== 'vpn') return ''
    if (groups.length === 1) return worldFile(groups[0])
    for (const [key, ids] of Object.entries(subscriptions))
      if (ids.length === groups.length && groups.every((g) => ids.includes(g.id)))
        return worldPreset(key, opt.ipsFirst)
    return ''
  }
  if (country === 'ir' && opt.target === 'vpn' && groups.length === 1) return iranFile(groups[0])
  if (country === 'ir' && opt.target === 'vpn')
    for (const [key, ids] of Object.entries(presets))
      if (ids.length === groups.length && groups.every((g) => ids.includes(g.id)))
        return 'v1/glinet/ir/' + key + (opt.ipsFirst ? '-ip-first' : '') + '.txt'
  if (groups.length !== all) return ''
  if (country !== 'ir')
    return opt.target === 'vpn' ? 'v1/glinet/' + country + '/geoip-' + country + '.txt' : ''
  if (opt.target === 'parent') return 'v1/glinet/ir/parental.txt'
  if (opt.target === 'vpn')
    return 'v1/glinet/ir/full-iran' + (opt.ipsFirst ? '-ip-first' : '') + '.txt'
  return ''
}
export function links(
  info: Info,
  country: string,
  groups: Group[],
  all: number,
  opt: Options,
  base: string,
) {
  const path = staticFile(country, groups, all, opt)
  const result: Record<string, string> = {}
  if (path) {
    if (base.startsWith('https:') || base.startsWith('http:'))
      result['This site'] = new URL(path, base).href
    for (const [label, url] of Object.entries(info.mirrors)) result[label] = url + '/' + path
  }
  return result
}
