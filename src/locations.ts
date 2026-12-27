// Keep the searchable location index independent of the public mirror.
type Row = Record<string, unknown>
const clean = (v: unknown) =>
  typeof v === 'string' && v.length <= 96 && !/[\x00-\x1f<>]/.test(v) ? v.trim() : ''
export function locations(input: any) {
  const rows = Array.isArray(input) ? input : input?.data
  if (!Array.isArray(rows)) throw Error('Expected a location array')
  const result = rows.map((r: Row) => {
    const country = clean(r.country_code).toUpperCase(),
      name = clean(r.name)
    if (!/^[A-Z]{2}$/.test(country) || !name) throw Error('Invalid country')
    const groups = Array.isArray(r.groups) ? r.groups : []
    return {
      country,
      name,
      cities: [...new Set(groups.map((g) => clean(g.city)).filter(Boolean))].sort(),
    }
  })
  if (!result.length) throw Error('Empty locations')
  return result
}

// Only the public community mirror can supply this file. Check the key set
// recursively so an unexpected private field cannot be forwarded.
export function publicDirectory(bytes: Buffer) {
  const allowed = new Set(
    'data info revision revision_hash changed fc pro_datacenters id name country_code status premium_only short_name p2p tz tz_offset loc_type force_expand dns_hostname groups city nick pro gps wg_pubkey wg_endpoint ovpn_x509 ping_ip ping_host link_speed nodes health ip ip2 ip3 hostname weight'.split(
      ' ',
    ),
  )
  JSON.parse(bytes.toString(), (key, value) => {
    if (key && !/^\d+$/.test(key) && !allowed.has(key))
      throw Error('Review the public directory schema')
    return value
  })
  return bytes
}
