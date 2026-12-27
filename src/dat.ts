// Wire schema: v2fly/v2ray-core/app/router/routercommon/common.proto.
// Only decode the domain type/value and CIDR fields. No attribute selectors.
import { BinaryReader } from '@bufbuild/protobuf/wire'
import ipaddr from 'ipaddr.js'
export type Lists = { suffix: string[]; exact: string[]; ip: string[]; skipped: number }
export const empty = (): Lists => ({ suffix: [], exact: [], ip: [], skipped: 0 })
function fields(bytes: Uint8Array, visit: (n: number, data: Uint8Array | number) => void) {
  const r = new BinaryReader(bytes)
  while (r.pos < r.len) {
    const [n, w] = r.tag()
    if (w === 2) visit(n, r.bytes())
    else if (w === 0) visit(n, r.uint32())
    else r.skip(w, n)
  }
}
const text = new TextDecoder('utf-8', { fatal: true })
export function decode(bytes: Uint8Array, ip: boolean) {
  const all = new Map<string, Lists>()
  fields(bytes, (id, entry) => {
    if (id !== 1 || typeof entry === 'number') throw Error('Invalid list')
    const out = empty()
    let tag = ''
    fields(entry, (field, v) => {
      if (field === 1 && typeof v !== 'number') tag = text.decode(v).toLowerCase()
      if (ip && field === 3 && v !== 0) throw Error('Inverse match unsupported')
      if (field !== 2 || typeof v === 'number') return
      if (ip) {
        let addr = '',
          prefix = 0
        fields(v, (k, p) => {
          if (k === 1 && typeof p !== 'number') addr = ipaddr.fromByteArray([...p]).toString()
          if (k === 2 && typeof p === 'number') prefix = p
        })
        if (!addr || prefix < 1 || prefix > (addr.includes(':') ? 128 : 32)) throw Error('Bad CIDR')
        out.ip.push(addr + '/' + prefix)
      } else {
        let type = 0,
          value = ''
        fields(v, (k, p) => {
          if (k === 1 && typeof p === 'number') type = p
          if (k === 2 && typeof p !== 'number') value = text.decode(p)
        })
        if (type === 2) out.suffix.push(value)
        else if (type === 3) out.exact.push(value)
        else if (type === 0 || type === 1) out.skipped++
        else throw Error('Unknown domain type')
      }
    })
    if (!tag || all.has(tag)) throw Error('Missing or duplicate tag ' + tag)
    all.set(tag, out)
  })
  if (!all.size) throw Error('Empty data')
  return all
}
