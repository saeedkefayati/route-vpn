import { unzipSync } from 'fflate'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import {
  mkdirSync,
  readFileSync,
  writeFileSync,
  existsSync,
  renameSync,
  rmSync,
  mkdtempSync,
} from 'node:fs'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'
import { domainToASCII } from 'node:url'
import ipaddr from 'ipaddr.js'
import { decode, empty, type Lists } from './dat.ts'
import { type Origin, type Group } from './catalog.ts'
import { locations, publicDirectory } from './locations.ts'
const origins: Origin[] = []
const folder = mkdtempSync(join(process.cwd(), '.atlas-'))
const cache = process.env.ATLAS_CACHE
const sha = (data: Uint8Array) => createHash('sha256').update(data).digest('hex')
async function download(url: string, key: string) {
  if (cache && existsSync(join(cache, key))) return readFileSync(join(cache, key))
  for (let i = 0; ; i++) {
    try {
      const headers: Record<string, string> = { 'User-Agent': 'route-atlas-sync' }
      if (url.startsWith('https://api.github.com/') && process.env.GH_TOKEN)
        headers.Authorization = 'Bearer ' + process.env.GH_TOKEN
      const r = await fetch(url, { headers, signal: AbortSignal.timeout(90000) })
      if (!r.ok || !r.body) throw Error(url + ' status ' + r.status)
      const parts: Uint8Array[] = []
      let n = 0
      for await (const part of r.body) {
        n += part.length
        if (n > 90_000_000) throw Error('Oversize')
        parts.push(part)
      }
      if (!n) throw Error('No data')
      return Buffer.concat(parts)
    } catch (err) {
      if (i === 2) throw err
      await new Promise((r) => setTimeout(r, 1500 * (i + 1)))
    }
  }
}
async function asset(repo: string, file: string) {
  const obj = JSON.parse(
    (
      await download(
        'https://api.github.com/repos/' + repo + '/releases/latest',
        repo.split('/')[1] + '.json',
      )
    ).toString(),
  )
  const info = obj.assets.find((a: any) => a.name === file)
  const url = info?.browser_download_url
  if (!url?.startsWith('https://github.com/' + repo + '/releases/download/'))
    throw Error('Missing asset ' + file)
  const data = await download(url, file),
    hash = sha(data)
  if ('sha256:' + hash !== info.digest) throw Error('Digest mismatch ' + file)
  origins.push({ repo, ref: obj.tag_name, file, hash })
  return data
}
const upstream = 'Chocolate4U/Iran-sing-box-rules'
async function srs() {
  const ref = JSON.parse(
    (
      await download(
        'https://api.github.com/repos/' + upstream + '/branches/rule-set',
        'branch.json',
      )
    ).toString(),
  ).commit.sha
  if (!/^[0-9a-f]{40}$/.test(ref)) throw Error('Bad revision')
  let bin = process.env.SING_BOX
  if (!bin) {
    if (process.platform !== 'linux' || process.arch !== 'x64')
      throw Error('Set SING_BOX to a local sing-box executable')
    const id = 'sing-box-1.14.11-linux-amd64'
    const tar = await download(
      'https://github.com/SagerNet/sing-box/releases/download/v1.14.11/' + id + '.tar.gz',
      id + '.tar.gz',
    )
    if (sha(tar) !== '4ee312005becc6cdb9315508f42238d2908eac62cde895d2000aa278ec7feeec')
      throw Error('Executable checksum failed')
    execFileSync('tar', ['-xz', '-C', folder, id + '/sing-box'], { input: tar })
    bin = join(folder, id, 'sing-box')
  }
  const output = new Map<string, Lists>()
  for (const tag of ['geosite', 'geoip']) {
    const file = tag + '-ir.srs',
      path = join(folder, file)
    const data = await download(
      'https://raw.githubusercontent.com/' + upstream + '/' + ref + '/' + file,
      tag + '-pinned.srs',
    )
    if (data.subarray(0, 3).toString() !== 'SRS') throw Error('Invalid SRS')
    origins.push({ repo: upstream, ref, file, hash: sha(data) })
    writeFileSync(path, data)
    execFileSync(bin, ['rule-set', 'decompile', '-o', path + '.json', path], { timeout: 60000 })
    const list = empty()
    for (const rule of JSON.parse(readFileSync(path + '.json', 'utf8')).rules) {
      if (Object.keys(rule).some((k) => !['domain_suffix', 'domain', 'ip_cidr'].includes(k)))
        throw Error('Unexpected SRS condition')
      for (const s of rule.domain_suffix ?? []) list.suffix.push(s)
      for (const s of rule.domain ?? []) list.exact.push(s)
      for (const s of rule.ip_cidr ?? []) list.ip.push(s)
    }
    output.set(tag + ':ir', list)
  }
  return output
}
function normalize(input: Lists) {
  let skipped = input.skipped
  function domains(items: string[]) {
    const values = new Set<string>()
    for (let s of items) {
      s = s.toLowerCase().replace(/\.$/, '')
      if (/[^a-z0-9.\-]/.test(s) && !/[\s\/#?@:]/.test(s)) s = domainToASCII(s)
      if (
        !s ||
        s.length > 253 ||
        !s
          .replace(/^\./, '')
          .split('.')
          .every((l) => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(l)) ||
        /^\d+(\.\d+)*$/.test(s)
      ) {
        skipped++
        continue
      }
      values.add(s)
    }
    return [...values].sort()
  }
  return { suffix: domains(input.suffix), exact: domains(input.exact), ip: input.ip, skipped }
}
async function run() {
  const [special, dlc, ips, services, hosted, ripe] = await Promise.all([
    srs(),
    asset('v2fly/domain-list-community', 'dlc.dat'),
    asset('v2fly/geoip', 'geoip.dat'),
    asset('Chocolate4U/Iran-v2ray-rules', 'geoip-services.dat'),
    asset('bootmortis/iran-hosted-domains', 'iran.dat'),
    asset('farshidmousavii/iran-ip-ranges', 'iran-ip-ranges.zip'),
  ])
  const domains = decode(dlc, false),
    networks = decode(ips, true)
  const groups: Group[] = JSON.parse(readFileSync('config/iran.json', 'utf8')).map(
    ([id, title, section]: string[]) => {
      const list =
        special.get(id) ?? (id.startsWith('geosite:') ? domains.get(id.split(':')[1]) : undefined)
      if (!list || !/^(geoip|geosite):[a-z0-9-]+$/.test(id)) throw Error('Unknown selector ' + id)
      const values = normalize(list)
      if (!(values.ip.length + values.suffix.length + values.exact.length))
        throw Error('Empty ' + id)
      for (const ip of values.ip) {
        const [addr, prefix] = ipaddr.parseCIDR(ip)
        if (!prefix || addr.range() !== 'unicast') throw Error('Unexpected range ' + ip)
      }
      return { id, title, section, provider: special.has(id) ? 'Chocolate4U' : 'V2Fly', ...values }
    },
  )
  if (new Set(groups.map((x) => x.id)).size !== groups.length) throw Error('Repeated ID')
  const dest = '.next-data'
  mkdirSync(dest, { recursive: true })
  const save = (k: string, g: Group[]) =>
    writeFileSync(join(dest, k + '.json.gz'), gzipSync(JSON.stringify({ country: k, groups: g })))
  save('ir', groups)
  const world: Group[] = []
  for (const [key, x] of domains) {
    const data = normalize(x)
    if (!(data.suffix.length + data.exact.length)) continue
    world.push({
      id: 'geosite:' + key,
      title: key,
      section: key.startsWith('category-') ? 'Categories' : 'Services',
      provider: 'V2Fly',
      ...data,
    })
  }
  const rawFile = 'raw/ipv4.txt'
  const raw4 = unzipSync(ripe, { filter: (x) => x.name === rawFile && x.originalSize < 2_000_000 })[
    rawFile
  ]
  if (!raw4) throw Error('Iran IPv4 file unavailable')
  const ranges = new TextDecoder()
    .decode(raw4)
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter((s) => s && !s.startsWith('#'))
  if (
    ranges.length < 500 ||
    ranges.some((s) => {
      if (!/^\d+(?:\.\d+){3}\/\d+$/.test(s)) return true
      const [addr, p] = ipaddr.IPv4.parseCIDR(s)
      return (
        addr.range() !== 'unicast' ||
        p < 8 ||
        ipaddr.IPv4.networkAddressFromCIDR(s).toString() !== addr.toString()
      )
    })
  )
    throw Error('Unexpected Iranian prefix data')
  world.push({
    ...empty(),
    id: 'geoip:ripe-ir',
    provider: 'Iran IP Ranges',
    section: 'Iran',
    title: 'RIPE Iran IPv4',
    ip: ranges,
  })
  const explicit = decode(hosted, false).get('ir')
  if (!explicit?.suffix.length) throw Error('Missing explicit Iran domains')
  world.push({
    ...normalize(explicit),
    id: 'geosite:hosted-ir',
    provider: 'Bootmortis',
    section: 'Iran',
    title: 'Explicit .ir domains',
  })
  for (const [key, data] of decode(services, true)) {
    if (!/^[a-z0-9-]+$/.test(key) || !data.ip.length) throw Error('Service list changed')
    world.push({
      ...data,
      id: 'geoip:' + key,
      provider: 'Chocolate4U',
      section: 'Service IPs',
      title: key,
    })
  }
  for (const group of groups) if (!world.some((x) => x.id === group.id)) world.push(group)
  if (new Set(world.map((g) => g.id)).size !== world.length) throw Error('Duplicate world selector')
  save('world', world)
  const countries = ['ir', 'world']
  for (const [k, x] of networks) {
    if (!/^[a-z]{2}$/.test(k) || k === 'zz' || k === 'ir' || !x.ip.length) continue
    countries.push(k)
    save(k, [
      {
        ...x,
        id: 'geoip:' + k,
        title: k.toUpperCase() + ' IP ranges',
        section: 'Network',
        provider: 'V2Fly',
      },
    ])
  }
  if (countries.length < 200) throw Error('Unexpected GeoIP catalog size')
  const url = process.env.WINDSCRIBE_PUBLIC_URL

  try {
    const community =
      'https://raw.githubusercontent.com/tn3w/Windscribe-IPs/master/windscribe_serverlist.json'
    if (url) {
      const u = new URL(url)
      if (
        u.origin !== 'https://assets.windscribe.com' ||
        !u.pathname.startsWith('/serverlist/') ||
        u.username ||
        u.password ||
        u.search ||
        u.hash
      )
        throw Error('Only public Windscribe server lists')
    }
    const raw = await download(url || community, 'public.json')
    const data = locations(JSON.parse(raw.toString()))
    if (data.length < 10) throw Error('Unexpected location count')
    if (!url) writeFileSync(join(dest, 'windscribe-serverlist.json'), publicDirectory(raw))

    if (url) origins.push({ repo: 'Windscribe', ref: 'public', hash: sha(raw), file: 'serverlist' })
    if (!url)
      origins.push({
        repo: 'tn3w/Windscribe-IPs',
        ref: 'master',
        hash: sha(raw),
        file: 'windscribe_serverlist.json',
      })
    writeFileSync(join(dest, 'locations.json'), JSON.stringify(data))
  } catch (e) {
    console.warn('Windscribe unavailable, retaining the bundled location snapshot.', e)
    for (const file of ['locations.json', 'windscribe-serverlist.json'])
      if (existsSync('data/' + file)) writeFileSync(join(dest, file), readFileSync('data/' + file))
    if (!existsSync(join(dest, 'locations.json'))) throw e
    origins.push({
      repo: 'tn3w/Windscribe-IPs',
      ref: 'fallback snapshot',
      hash: sha(readFileSync(join(dest, 'locations.json'))),
      file: 'locations.json',
    })
  }
  origins.sort((a, b) => a.file.localeCompare(b.file))
  writeFileSync(
    join(dest, 'metadata.json'),
    JSON.stringify(
      { date: new Date().toISOString(), origins, countries, locations: true },
      null,
      2,
    ),
  )
  rmSync('.old-data', { recursive: true, force: true })
  if (existsSync('data')) renameSync('data', '.old-data')
  renameSync(dest, 'data')
  console.log(
    groups.map((g) => [g.id, g.suffix.length + g.ip.length + g.exact.length]),
    countries.length,
    world.length,
  )
}
try {
  rmSync('.next-data', { recursive: true, force: true })
  await run()
} finally {
  rmSync(folder, { force: true, recursive: true })
}
