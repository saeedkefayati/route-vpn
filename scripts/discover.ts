// Review-only discovery. Repository metadata never changes routing policy.
const custom = process.argv.slice(2).join(' ')
const seen = new Set<string>()
for (const term of custom
  ? [custom]
  : ['iran geosite', 'iran geoip', 'iran hosted domains', 'geosite geoip'].map(
      (q) => q + ' in:name,description,readme',
    )) {
  const params = new URLSearchParams({
    q: term + ' archived:false',
    sort: 'updated',
    per_page: '100',
  })
  const r = await fetch('https://api.github.com/search/repositories?' + params, {
    headers: {
      'User-Agent': 'route-atlas-discovery',
      ...(process.env.GH_TOKEN ? { Authorization: 'Bearer ' + process.env.GH_TOKEN } : {}),
    },
  })
  if (!r.ok) throw Error('Search unavailable ' + r.status)
  const { items } = (await r.json()) as {
    items: { full_name: string; pushed_at: string; license?: { spdx_id: string } }[]
  }
  console.log(
    '## Sources to review\n\nCheck the actual tags, release provenance, data terms and coverage before adopting a source.\n',
  )
  for (const item of items)
    if (!seen.has(item.full_name) && /^[\w.-]+\/[\w.-]+$/.test(item.full_name)) {
      seen.add(item.full_name)
      console.log(
        '- https://github.com/' +
          item.full_name +
          ' · ' +
          item.pushed_at.slice(0, 10) +
          ' · ' +
          (item.license?.spdx_id || 'Undeclared'),
      )
    }
}
