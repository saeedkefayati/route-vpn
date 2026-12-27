import directory from '../config/directory.json' with { type: 'json' }
import { topic, topics, region, labelFor } from '../src/topics.ts'
import { gunzipSync } from 'fflate'
import {
  createElement,
  Download,
  FileDown,
  Globe2,
  Network,
  Landmark,
  School,
  Users,
  Newspaper,
  ShoppingBag,
  Server,
  Building2,
  Filter,
  Eye,
  Search,
  Link2,
  ArrowDownToLine,
  Share2,
  ChevronDown,
  Github,
  X,
} from 'lucide'
import { type Info, type Group, type Catalog, slug, pretty, nameFor } from '../src/catalog.ts'
import { compose, references, formats, match, ext, defaults, type Options } from '../src/engine.ts'
import { links, presets, subscriptions } from '../src/paths.ts'
import { query, parseSelection } from '../src/selection.ts'
import { globe } from './globe.ts'
declare global {
  interface Window {
    __atlas: {
      raw: string
      locations: { name: string; country: string; cities: string[] }[]
      notices?: string
      info: Info
      packs: Record<string, string>
      offline: boolean
    }
  }
}
const { info, packs, offline } = window.__atlas
const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const select = (id: string) => $<HTMLSelectElement>(id)
const input = (id: string) => $<HTMLInputElement>(id)
const btn = (id: string) => $<HTMLButtonElement>(id)
const fmt = (n: number) => n.toLocaleString('en-US')
const escape = (x: string) =>
  x
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
const icons: Record<string, typeof Search> = {
  offline: FileDown,
  github: Github,
  globe: Globe2,
  filter: Filter,
  eye: Eye,
  search: Search,
  link: Link2,
  download: Download,
  share: Share2,
  down: ChevronDown,
  close: X,
  General: Globe2,
  Network,
  Finance: Landmark,
  Education: School,
  Community: Users,
  Media: Newspaper,
  Commerce: ShoppingBag,
  Technology: Server,
  'Public services': Building2,
}
function icon(node: typeof Search, size = 17) {
  const svg = createElement(node)
  svg.setAttribute('width', String(size))
  svg.setAttribute('height', String(size))
  svg.setAttribute('stroke-width', '1.8')
  svg.setAttribute('aria-hidden', 'true')
  return svg
}
document
  .querySelectorAll<HTMLElement>('[data-i]')
  .forEach((x) => x.prepend(icon(icons[x.dataset.i!]!)))
const dialog = document.querySelector('dialog')!
function modal(title: string, html: string) {
  $('modalTitle').textContent = title
  $('body').innerHTML = html
  dialog.showModal()
  dialog.scrollTop = 0
}
$('close').onclick = () => dialog.close()
let timer = 0
function notice(text: string) {
  const toast = $('toast')
  toast.textContent = text
  toast.hidden = false
  clearTimeout(timer)
  timer = window.setTimeout(() => (toast.hidden = true), 3500)
}
async function copy(value: string) {
  try {
    await navigator.clipboard.writeText(value)
    notice('Link copied')
  } catch {
    modal('Copy link', '<input readonly style="width:100%" id="url">')
    input('url').value = value
    input('url').select()
  }
}
function save(text: string, name: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(
    new Blob([text], {
      type: name.endsWith('.json') ? 'application/json' : 'text/plain;charset=utf-8',
    }),
  )
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 3000)
}
function fill(sel: HTMLSelectElement, items: Record<string, string>) {
  sel.replaceChildren(...Object.entries(items).map(([k, v]) => new Option(v, k)))
}
const date = new Date(info.date).toLocaleDateString('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
})
$('date').textContent = 'Snapshot · ' + date
const country = select('country'),
  filter = select('group'),
  search = input('search'),
  target = select('target'),
  order = select('order'),
  dedupe = input('dedupe'),
  all = input('all'),
  mirror = select('mirror')
fill(
  country,
  Object.fromEntries(
    info.countries
      .filter((k) => !['zz', 'eu'].includes(k))
      .map((k) => [k, pretty(k)])
      .sort((a, b) => a[1].localeCompare(b[1])),
  ),
)
fill(target, formats)
if (info.repo) {
  $('git').hidden = false
  $<HTMLAnchorElement>('git').href = 'https://github.com/' + info.repo
}
$('offline').hidden = offline
$('report').hidden = offline
$('credits').onclick = () =>
  modal(
    'Credits',
    '<p>Map by Natural Earth. Icons by Lucide. Inter by Rasmus Andersson.</p><p>Country data from <a href="https://db-ip.com/">DB-IP</a> via V2Fly. Iranian rules from Chocolate4U and V2Fly.</p>' +
      (offline
        ? '<pre>' + escape(window.__atlas.notices || '') + '</pre>'
        : '<a href="NOTICE.txt">Full notices and licenses</a>'),
  )
$('locations').hidden = !info.locations
$('locations').onclick = () => {
  const data = window.__atlas.locations
  modal(
    'Windscribe locations',
    '<p>Community location directory. Separate from routing files. The list does not indicate live availability.</p><label class="search"><input id="city" type="search" placeholder="Country or city" aria-label="Country or city"></label><button id="locationSave" class="btn primary wide">Download filtered JSON</button><button class="btn secondary wide" id="raw">Download full public JSON</button><div id="cityList"></div>',
  )
  $('raw').hidden = !window.__atlas.raw
  $('raw').onclick = () => save(window.__atlas.raw, 'windscribe-serverlist.json')
  const city = input('city')
  const refresh = () => {
    const selected = data.filter((x) =>
      (x.country + ' ' + x.name + ' ' + x.cities.join(' '))
        .toLowerCase()
        .includes(city.value.trim().toLowerCase()),
    )
    $('cityList').innerHTML =
      selected
        .map(
          (x) =>
            '<p><b>' +
            escape(x.country + ' · ' + x.name) +
            '</b><br>' +
            escape(x.cities.join(', ')) +
            '</p>',
        )
        .join('') || '<p>No matches</p>'
    btn('locationSave').disabled = !selected.length
    $('locationSave').onclick = () => save(JSON.stringify(selected, null, 2), 'locations.json')
  }
  city.oninput = refresh
  refresh()
  city.focus()
}
$('guide').onclick = () =>
  modal(
    'Set up GL.iNet',
    '<p>1. Select VPN policy or Parental control and choose your sets. Check the preview and file size before importing.</p><p>2. For a published preset, copy a subscription URL. In the VPN dashboard, choose Policy Mode and edit the destination. On firmware with Subscription URL, paste the raw text address.</p><p>3. To route these destinations outside the VPN, exclude this list from your VPN tunnel. Check other tunnel priorities and the kill switch. Test both an included and an unrelated destination.</p><p>Share selection opens the builder. A router needs a plain text URL. For a custom mix, download the file and import or paste it where supported.</p><a href="https://docs.gl-inet.com/router/en/4/tutorials/how_to_configure_domain_and_ip_filtering_rules_for_glinet_routers_via_an_online_text_file/">Read GL.iNet documentation</a>',
  )
$('sources').onclick = () =>
  modal(
    'Sources',
    '<p>Active inputs. Select a topic for services across countries. Choose Iran under Region for additional domestic datasets. Directory entries below are for review only.</p>' +
      Object.entries(directory)
        .map(
          ([name, repos]) =>
            '<details><summary>' +
            name +
            ' · ' +
            repos.length +
            ' related repositories</summary>' +
            repos
              .map(
                (r) =>
                  '<a href="https://github.com/' +
                  r +
                  '" rel="noreferrer" target="_blank">' +
                  r +
                  '</a>',
              )
              .join('<br>') +
            '</details>',
        )
        .join('') +
      '<h3>Active data files</h3>' +
      info.origins
        .map(
          (o) =>
            '<p><a href="https://github.com/' +
            escape(o.repo) +
            '">' +
            escape(o.repo) +
            '</a><br>' +
            escape(o.file) +
            ' · ' +
            escape(o.ref.slice(0, 16)) +
            '<br><small>SHA-256 ' +
            escape(o.hash) +
            '</small></p>',
        )
        .join('') +
      (info.locations && !offline
        ? '<a href="locations.json" download>Download Windscribe location names</a>'
        : ''),
  )
let activeTopic = '',
  area = 'all'
const clean = input('clean')
const engines = { vpn: 'GL.iNet', xray: 'Xray', sing: 'sing-box', hy: 'Hysteria 2' }
for (const [id, label] of Object.entries(engines)) {
  const button = document.createElement('button')
  button.textContent = label
  button.dataset.core = id
  button.onclick = () => {
    target.value = id
    update()
  }
  $('engines').append(button)
}
function topicUI() {
  $('topics').innerHTML = ['', ...topics]
    .map(
      (t) =>
        '<button data-topic="' +
        t +
        '" aria-pressed="' +
        (activeTopic === t) +
        '">' +
        (t || 'All topics') +
        '</button>',
    )
    .join('')
  $('scope').hidden = catalog.country !== 'world'
  if (catalog.country === 'world') {
    const codes = [
      ...new Set(
        catalog.groups.filter((g) => !activeTopic || topic(g) === activeTopic).map(region),
      ),
    ]
    const values = Object.fromEntries(
      codes.map((code) => [code, code === 'global' ? 'Global' : pretty(code)]),
    )
    fill(select('region'), { all: 'All regions', ...values })
    if (!codes.includes(area)) area = 'all'
    select('region').value = area
  }
}
$('topics').onclick = (e) => {
  const tag = (e.target as HTMLElement).dataset.topic
  if (tag === undefined) return
  if (catalog.country !== 'world') {
    const p = new URLSearchParams({
      topic: tag,
      empty: '1',
      format: target.value,
      sort: order.value === 'ip' ? 'ip-first' : 'domain',
      'non-repetitive': dedupe.checked ? '1' : '0',
      comments: clean.checked ? '0' : '1',
    })
    load('world', p)
    return
  }
  activeTopic = tag
  area = 'all'
  filter.value = ''
  search.value = ''
  topicUI()
  activate('all')
  update()
}
select('region').onchange = () => {
  area = select('region').value
  limit = 50
  list()
  update()
}
$('clear').onclick = () => {
  picked.clear()
  list()
  update()
}
let catalog: Catalog,
  picked = new Set<string>(),
  tab = 'all',
  limit = 50,
  shown: Group[] = [],
  current: Group[] = [],
  output = compose([]),
  options = { ...defaults }
function label(g: Group) {
  return g.title + ' ' + g.id + ' ' + slug(g.id) + ' ' + g.provider + ' ' + g.section
}
function find(g: Group, q: string) {
  return (
    label(g).toLowerCase().includes(q) || ((q.includes('.') || q.includes(':')) && !!match(g, q))
  )
}
$('lookup').onclick = () => {
  modal(
    'Look up a rule',
    '<p>Search ' +
      escape(pretty(catalog.country)) +
      ' by domain, IP, GeoIP or GeoSite tag. Results describe source sets before export filtering.</p><label class="search"><input type="search" id="lookupQuery" aria-label="Query" placeholder="e.g. bankmellat.ir or geoip:ir"></label><div id="results"></div>',
  )
  const field = input('lookupQuery')
  field.focus()
  field.oninput = () => {
    const q = field.value.trim().toLowerCase()
    const hits = q ? catalog.groups.filter((g) => find(g, q)) : []
    $('results').innerHTML = hits.length
      ? hits
          .slice(0, 60)
          .map(
            (g) =>
              '<p><b>' +
              escape(g.title) +
              '</b><br>' +
              escape(g.id) +
              ' · ' +
              escape(match(g, q) || g.provider) +
              '</p>',
          )
          .join('')
      : q
        ? '<p>No matches in this catalog.</p>'
        : ''
  }
}
function update() {
  current = catalog.groups.filter((g) => picked.has(g.id))
  options = {
    target: target.value as Options['target'],
    ipsFirst: order.value === 'ip',
    dedupe: dedupe.checked,
  }
  const textMode = ext(options.target) === 'txt'
  $('commentField').hidden = !textMode
  options.comments = textMode && !clean.checked
  document
    .querySelectorAll<HTMLElement>('[data-core]')
    .forEach((el) =>
      el.setAttribute(
        'aria-pressed',
        String(el.dataset.core === (target.value === 'parent' ? 'vpn' : target.value)),
      ),
    )
  $('refs').hidden = $('tagNote').hidden = target.value !== 'xray' || !current.length
  btn('refs').disabled = !references(current, options.ipsFirst)
  $('tagNote').textContent =
    'Compact tag list needs matching GeoSite and GeoIP files. Service IPs require Chocolate4U data. Bootmortis needs iran.dat.' +
    (current.some((g) => g.id === 'geoip:ripe-ir') ? ' RIPE text has no tag and is omitted.' : '')
  output = compose(current, options)
  const { count, domains, ips, removed, omitted } = output
  select('preset').value =
    current.length === catalog.groups.length
      ? '*'
      : Object.entries(catalog.country === 'world' ? subscriptions : presets).find(
          ([, ids]) => ids.length === picked.size && ids.every((x) => picked.has(x)),
        )?.[0] || ''
  $('count').textContent = fmt(count)
  $('picked').textContent = fmt(current.length) + ' of ' + fmt(catalog.groups.length) + ' sets'
  $('domains').textContent = fmt(domains) + ' domains'
  $('ips').textContent = fmt(ips) + ' IP ranges'
  $('meter').style.width = (count ? (domains * 100) / count : 0) + '%'
  $('meter').parentElement!.style.opacity = count ? '1' : '0.15'
  $('removed').textContent = removed ? fmt(removed) + ' removed' : ''
  $('omitted').textContent = fmt(omitted) + ' unsupported entries excluded'
  $('why').textContent =
    target.value === 'vpn' || target.value === 'parent'
      ? 'The conservative GL.iNet export omits standalone suffixes, public suffixes, unsupported exact matches, regular expressions and IPv6. Parental control also excludes all IPs. A subdomain rule may not match its descendants.'
      : 'This catalog exports literal domains, domain suffixes and IPs. Keywords and regular expressions are omitted. Leading-dot suffixes are preserved only in sing-box.'
  $('orderField').hidden = target.value === 'parent'
  btn('download').disabled = btn('preview').disabled = !count
  btn('download').lastChild!.textContent = ' Download .' + ext(options.target)
  const urls = links(info, catalog.country, current, catalog.groups.length, options, location.href)
  const old = mirror.value
  fill(mirror, Object.fromEntries(Object.entries(urls).map(([k, v]) => [v, k])))
  if ([...mirror.options].some((o) => o.value === old)) mirror.value = old
  $('mirrorField').hidden = !mirror.value || !count
  $('copy').hidden = $('rawLink').hidden = !mirror.value || !count
  input('rawLink').value = mirror.value
  $('recipe').hidden =
    !!mirror.value ||
    !count ||
    target.value !== 'vpn' ||
    !['ir', 'world'].includes(catalog.country) ||
    options.comments ||
    !dedupe.checked
  $('hint').textContent = !count
    ? 'Choose a compatible set to export.'
    : options.comments
      ? 'Annotated review copy. Remove comments before router import.'
      : mirror.value
        ? 'Use the raw text URL in your router. Switch mirrors here if a host is unreachable.'
        : options.target === 'hy'
          ? 'Server ACL for Hysteria 2. Requires a direct outbound.'
          : options.target === 'xray'
            ? 'Routing fragment. Provide an outbound named direct.'
            : options.target === 'sing'
              ? 'Import as a source rule set.'
              : offline
                ? 'Offline snapshot. Open a published site for subscription URLs.'
                : 'Share selection opens the builder. Download this custom mix to use it in your router.'
  const params = stateQuery()
  if (location.protocol !== 'file:' && params.length < 7600)
    history.replaceState(null, '', '?' + params)
  else if (params.length >= 7600 && location.protocol !== 'file:')
    history.replaceState(null, '', location.pathname)
}
function stateQuery() {
  const params = new URLSearchParams(query(catalog, picked, options))
  if (activeTopic) params.set('topic', activeTopic)
  if (area !== 'all') params.set('region', area)
  return params.toString()
}
function list() {
  const q = search.value.trim().toLowerCase()
  shown = catalog.groups.filter(
    (g) =>
      (tab === 'picked' ||
        ((!activeTopic || topic(g) === activeTopic) &&
          (area === 'all' || region(g) === area) &&
          (!filter.value || filter.value === g.section))) &&
      (tab === 'all' || (tab === 'picked' ? picked.has(g.id) : g.id.startsWith(tab + ':'))) &&
      (!q || find(g, q)),
  )
  if (catalog.country === 'world')
    shown.sort((a, b) =>
      region(a) === region(b)
        ? a.title.localeCompare(b.title)
        : region(a) === 'global'
          ? -1
          : region(b) === 'global'
            ? 1
            : region(a).localeCompare(region(b)),
    )
  $('visible').textContent = 'Rule set (' + fmt(shown.length) + ')'
  const checked = shown.filter((g) => picked.has(g.id)).length
  all.checked = !!shown.length && checked === shown.length
  all.indeterminate = checked > 0 && !all.checked
  all.disabled = !shown.length
  $('more').hidden = shown.length <= limit
  $('rows').innerHTML =
    shown
      .slice(0, limit)
      .map((g, i) => {
        const n = g.ip.length + g.suffix.length + g.exact.length
        return (
          (catalog.country === 'world' && (!i || region(shown[i - 1]) !== region(g))
            ? '<div class="groupTitle">' +
              (region(g) === 'global' ? 'Global' : escape(pretty(region(g)))) +
              '</div>'
            : '') +
          '<div class="item"><label><input type="checkbox" data-row="' +
          i +
          '" ' +
          (picked.has(g.id) ? 'checked' : '') +
          '><span class="tile ' +
          escape(g.section) +
          '">' +
          icon(icons[g.section] || Globe2, 19).outerHTML +
          '</span><span><strong>' +
          escape(g.title) +
          '</strong><small>' +
          escape(g.id) +
          ' · ' +
          escape(g.provider) +
          '</small></span></label><span class="numbers">' +
          fmt(n) +
          '</span><button class="square" data-get="' +
          i +
          '" aria-label="Download ' +
          escape(g.title) +
          '" title="Download this set">' +
          icon(ArrowDownToLine, 17).outerHTML +
          '</button></div>'
        )
      })
      .join('') || '<p class="empty">No matching sets. Try another search or group.</p>'
}
function activate(key: string) {
  tab = key
  document.querySelectorAll<HTMLElement>('[data-t]').forEach((el) => {
    el.classList.toggle('active', el.dataset.t === key)
    el.setAttribute('aria-pressed', String(el.dataset.t === key))
  })
  limit = 50
  list()
}
$('rows').onchange = (e) => {
  const el = e.target as HTMLInputElement,
    id = shown[Number(el.dataset.row)].id
  if (el.checked) picked.add(id)
  else picked.delete(id)
  list()
  update()
  $<HTMLElement>('rows')
    .querySelector<HTMLInputElement>('[data-row="' + el.dataset.row + '"]')
    ?.focus({ preventScroll: true })
}
$('rows').onclick = (e) => {
  const b = (e.target as Element).closest<HTMLElement>('[data-get]')
  if (!b) return
  const g = shown[Number(b.dataset.get)],
    result = compose([g], options)
  if (!result.count) return notice('No compatible rules for this format')
  save(result.text, slug(g.id) + '.' + ext(options.target))
}
all.onchange = () => {
  for (const g of shown)
    if (all.checked) picked.add(g.id)
    else picked.delete(g.id)
  list()
  update()
}
document
  .querySelectorAll<HTMLElement>('[data-t]')
  .forEach((el) => (el.onclick = () => activate(el.dataset.t!)))
$('more').onclick = () => {
  limit += 100
  list()
}
filter.onchange = () => {
  limit = 50
  list()
}
search.oninput = () => {
  limit = 50
  list()
}
document.addEventListener('keydown', (e) => {
  if (e.key === '/' && !dialog.open && document.activeElement !== search) {
    e.preventDefault()
    search.focus()
  }
})
mirror.onchange = () => {
  input('rawLink').value = mirror.value
}
$('refs').onclick = () => save(references(current, options.ipsFirst), 'xray-tags.txt')
$('recipe').onclick = () => {
  const file = catalog.country === 'ir' ? 'presets' : 'subscriptions'
  const obj = {
    ...(catalog.country === 'ir' ? presets : subscriptions),
    'my-list': current.map((g) => g.id),
  }
  modal(
    'Publish a subscription',
    '<p>Merge the new entry into <code>config/' +
      file +
      '.json</code> on main. Use a unique name. GitHub Actions will create both orders and refresh them daily.</p><pre>' +
      escape(JSON.stringify({ 'my-list': obj['my-list'] }, null, 2)) +
      '</pre><p>Path after publishing</p><code>v1/glinet/' +
      (file === 'presets' ? 'ir' : 'sets') +
      '/my-list' +
      (options.ipsFirst ? '-ip-first' : '') +
      '.txt</code><button id="saveConfig" class="btn secondary wide">Download proposed config</button>',
  )
  $('saveConfig').onclick = () => save(JSON.stringify(obj, null, 2) + '\n', file + '.json')
}
target.onchange = clean.onchange = dedupe.onchange = order.onchange = update
$('preview').onclick = () => {
  modal(
    'Export preview',
    '<p>' +
      fmt(output.count) +
      ' rules · ' +
      fmt(new Blob([output.text]).size) +
      ' bytes. Showing the first 100 lines.</p><pre id="lines"></pre>',
  )
  $('lines').textContent = output.text.split('\n', 100).join('\n')
}
$('download').onclick = () => {
  const name =
    current.length === 1
      ? slug(current[0].id)
      : current.length === catalog.groups.length
        ? 'full ' + nameFor(catalog.country)
        : 'custom-' + catalog.country
  save(output.text, name + '.' + ext(options.target))
}
$('copy').onclick = () => copy(mirror.value)
$('share').onclick = () => {
  const q = '?' + stateQuery()
  if (q.length > 7500)
    return notice('Selection is too large for a portable URL. Download it instead.')
  const site = info.mirrors['GitHub Pages'] || info.mirrors.Cloudflare || info.mirrors.Netlify
  if (location.protocol === 'file:' && !site)
    return modal(
      'Selection parameters',
      '<p>Append this query to the published builder URL. This offline file has no configured site.</p><pre>' +
        escape(q) +
        '</pre>',
    )
  copy(location.protocol === 'file:' ? site + '/' + q : new URL(q, location.href).href)
}
let seq = 0
async function load(key: string, params = new URLSearchParams()) {
  const run = ++seq
  try {
    if (!info.countries.includes(key)) throw Error('Unknown country')
    let bytes
    if (packs[key]) bytes = Uint8Array.from(atob(packs[key]), (s) => s.charCodeAt(0))
    else {
      const r = await fetch('./catalog/' + key + '.bin')
      if (!r.ok) throw Error('File unavailable')
      bytes = new Uint8Array(await r.arrayBuffer())
    }
    if (run !== seq) return
    catalog = JSON.parse(new TextDecoder().decode(gunzipSync(bytes)))
    if (key === 'world')
      for (const g of catalog.groups) {
        if (g.title === g.id.split(':')[1]) g.title = labelFor(g.id)
        g.section = topic(g)
      }
    activeTopic =
      key === 'world' && topics.includes(params.get('topic') || '') ? params.get('topic')! : ''
    area = params.get('region') || 'all'
    topicUI()
    const state = parseSelection(params, catalog)
    clean.checked = !state.opts.comments
    if (state.unknown) notice('Some tags were not found in this catalog.')
    picked = state.picked
    target.value = state.opts.target
    order.value = state.opts.ipsFirst ? 'ip' : 'domain'
    dedupe.checked = state.opts.dedupe
    country.value = key
    search.value = ''
    $('presetBox').hidden = key !== 'ir' && key !== 'world'
    fill(select('preset'), {
      '': 'Custom selection',
      ...(key === 'ir' ? { '*': 'Full Iran' } : {}),
      ...Object.fromEntries(
        Object.keys(key === 'world' ? subscriptions : presets).map((key) => [
          key,
          key
            .split('-')
            .map((v) => v[0].toUpperCase() + v.slice(1))
            .join(' '),
        ]),
      ),
    })
    $('title').textContent =
      key === 'world' ? 'Global routing rules' : pretty(key) + ' routing rules'
    $('subtitle').textContent =
      key === 'ir'
        ? 'Choose domain and IP sets to build your routing file.'
        : key === 'world'
          ? 'Combine domains and IPs across platforms and regions.'
          : 'Build a routing file from country IP ranges.'
    $('total').textContent = fmt(catalog.groups.length)
    const sections = [...new Set(catalog.groups.map((g) => g.section))].sort()
    fill(filter, { '': 'All groups', ...Object.fromEntries(sections.map((s) => [s, s])) })
    activate('all')
    update()
  } catch (e) {
    console.error(e)
    country.value = catalog?.country || 'ir'
    notice('Could not load this catalog. Try a different mirror.')
  }
}
country.onchange = () =>
  load(
    country.value,
    new URLSearchParams({
      format: target.value,
      comments: clean.checked ? '0' : '1',
      'non-repetitive': dedupe.checked ? '1' : '0',
      sort: order.value === 'ip' ? 'ip-first' : 'domain',
    }),
  )
select('preset').onchange = () => {
  const key = select('preset').value
  if (!key) return
  picked = new Set(
    key === '*'
      ? catalog.groups.map((g) => g.id)
      : ((catalog.country === 'world' ? subscriptions : presets) as Record<string, string[]>)[key],
  )
  activeTopic = ''
  area = 'all'
  topicUI()
  filter.value = ''
  search.value = ''
  activate('all')
  update()
}
$('reset').onclick = () => load(catalog.country)
const params = new URLSearchParams(location.search)
globe()
load(
  !params.has('country') && params.has('topic')
    ? 'world'
    : [...country.options].some((o) => o.value === params.get('country'))
      ? params.get('country')!
      : 'ir',
  params,
)
