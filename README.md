# Route Atlas

Build domain and IP lists for GL.iNet, Xray, sing-box and Hysteria. Choose services or countries, remove duplicates and download files locally.

[![Build and publish](https://github.com/saeedkefayati/route-vpn/actions/workflows/publish.yml/badge.svg)](https://github.com/saeedkefayati/route-vpn/actions/workflows/publish.yml)

[Open the rule builder](https://saeedkefayati.github.io/route-vpn/) · [Offline edition](https://saeedkefayati.github.io/route-vpn/atlas-offline.html) · [Daily builds](https://github.com/saeedkefayati/route-vpn/actions/workflows/publish.yml) · [Checksums](https://raw.githubusercontent.com/saeedkefayati/route-vpn/dist/SHA256SUMS)

Alternative builders: [Cloudflare Pages](https://route-vpn.pages.dev/) · [Netlify](https://saeedkefayati-route-vpn.netlify.app/)

## GL.iNet subscriptions

1. For GL.iNet VPN, copy **Iran TXT** from the table for the full Iran list. For parental control use the [domains-only list](https://saeedkefayati.github.io/route-vpn/v1/glinet/ir/parental.txt).
2. Paste the TXT address into the destination policy on supported firmware. Choose whether to include or exclude these destinations and test a known domain. [GL.iNet guide](https://docs.gl-inet.com/router/en/4/tutorials/how_to_configure_domain_and_ip_filtering_rules_for_glinet_routers_via_an_online_text_file/)
3. For a custom list, open the builder and download the file. **Share selection** opens a web page. Only direct TXT links work as router subscriptions.

| Host | Full Iran | Social, IP first | AI |
| --- | --- | --- | --- |
| GitHub Raw | [Iran TXT](https://raw.githubusercontent.com/saeedkefayati/route-vpn/dist/v1/glinet/ir/full-iran.txt) | [Social TXT](https://raw.githubusercontent.com/saeedkefayati/route-vpn/dist/v1/glinet/sets/social-ip-first.txt) | [AI TXT](https://raw.githubusercontent.com/saeedkefayati/route-vpn/dist/v1/glinet/sets/ai.txt) |
| jsDelivr | [Iran TXT](https://cdn.jsdelivr.net/gh/saeedkefayati/route-vpn@dist/v1/glinet/ir/full-iran.txt) | [Social TXT](https://cdn.jsdelivr.net/gh/saeedkefayati/route-vpn@dist/v1/glinet/sets/social-ip-first.txt) | [AI TXT](https://cdn.jsdelivr.net/gh/saeedkefayati/route-vpn@dist/v1/glinet/sets/ai.txt) |
| GitHub Pages | [Iran TXT](https://saeedkefayati.github.io/route-vpn/v1/glinet/ir/full-iran.txt) | [Social TXT](https://saeedkefayati.github.io/route-vpn/v1/glinet/sets/social-ip-first.txt) | [AI TXT](https://saeedkefayati.github.io/route-vpn/v1/glinet/sets/ai.txt) |
| Netlify | [Iran TXT](https://saeedkefayati-route-vpn.netlify.app/v1/glinet/ir/full-iran.txt) | [Social TXT](https://saeedkefayati-route-vpn.netlify.app/v1/glinet/sets/social-ip-first.txt) | [AI TXT](https://saeedkefayati-route-vpn.netlify.app/v1/glinet/sets/ai.txt) |
| Cloudflare Pages | [Iran TXT](https://route-vpn.pages.dev/v1/glinet/ir/full-iran.txt) | [Social TXT](https://route-vpn.pages.dev/v1/glinet/sets/social-ip-first.txt) | [AI TXT](https://route-vpn.pages.dev/v1/glinet/sets/ai.txt) |

Scheduled refresh runs at 02:17 UTC. Mirrors can lag behind the latest successful build. Save the offline edition while connected. If a host is unavailable, switch to another link in the same column.

## Custom lists

Choose GL.iNet VPN → Social and filter by region. Select Meta domains, Twitter IP ranges and Iranian social domains. The Social preset in config/subscriptions.json selects exactly these three sets. Turn on deduplication and Remove comments. Choose IP first. After publication, fetch the following path from the dist branch or Pages.

    v1/glinet/sets/social-ip-first.txt

For a custom world selection, use Make this a daily subscription. Merge the generated entry into config/subscriptions.json with a unique lowercase slug and push main. For the Iran-only catalog use config/presets.json. Shared selection links open HTML. A local offline snapshot built without host settings offers downloads. Commented TXT is for inspection. Keep comments removed for GL.iNet.

Extra Iran feeds are opt-in under the world catalog. The hosted domain feed needs iran.dat for compact Xray references. The RIPE-derived feed has no native Xray reference. Twitter IPs require compatible service data. See NOTICE.txt and Sources for provenance. A tag lookup requires the corresponding data file on the target. Scheduled builds refresh dist, not the snapshot on main.

## Run locally

Use Node.js 24 and npm in the directory containing package.json.

```sh
npm ci --ignore-scripts
npm run verify
npm run dev
```

Open [the builder](http://127.0.0.1:4173/). The supplied data snapshot is sufficient for the first build. Stop the server before running `CHROME=/path/to/chrome npm run browser`. The browser check uses its own local server. Open `dist/atlas-offline.html` directly to use every catalog offline. The regular index loads extra countries as needed. Save the offline edition **before** an outage. Downloads generated locally stay on-device. The page URL can reveal selected categories to a host. Domain and IP lookup text stays local.

To refresh sources on Linux x86-64 run `npm run sync && npm run verify`. The refresh checks the official sing-box Linux archive against the pinned SHA-256 and extracts only the executable for SRS conversion. On macOS install sing-box separately and run `SING_BOX="$(command -v sing-box)" npm run sync`. On other architectures supply the absolute path with SING_BOX. Node builds and browser downloads use the same TypeScript implementation. No sing-box executable runs in the browser.

## Deploy your own fork

1. Create an empty public repository and push the extracted project directory on branch **main**. Include the hidden .github folder. Review [third-party data terms](NOTICE.txt) before public redistribution. Grant the publication job permission to write the generated dist branch.
2. To host the builder on GitHub Pages, select **Settings → Pages → GitHub Actions**. Add the repository Actions variable `PAGES_URL` with your actual project URL, usually `https://OWNER.github.io/REPO`. Without this variable, publishing still updates dist and generates Raw and jsDelivr links.
3. Run **Actions → Build and publish → Run workflow**. Open the Pages deployment or any independent copy. Inspect the summary and manifest. Test an individual file before using the combined file. In the UI use **Copy subscription URL** for a router, **Share selection** for another person.
4. To host an independent copy, connect the **dist** branch to Cloudflare Pages or Netlify. Use the repository root as the published directory, no framework, no build, and disable preview builds for main. Alternatively upload the contents of the generated dist directory as a static site. Enter only live HTTPS base URLs in `CF_URL` and `NETLIFY_URL`, then rerun the workflow. `EXTRA_MIRRORS` accepts a JSON map such as `{"Backup":"https://rules.example.org"}`. A variable advertises an existing mirror. It does not create hosting accounts or deploy content to them. Verify that a new dist commit triggers the provider and that the provider serves the text files without redirects to an HTML app.
5. Check logs daily after 02:17 UTC. Schedules can be delayed or disabled by GitHub. Raw and Pages depend on GitHub. jsDelivr may cache an earlier copy. Independent hosts can continue serving their last deployment during a GitHub outage. Mirror choice is manual. Limits and free plans vary. Never assume a router automatically tries another URL.

For a new empty GitHub repository, after confirming the data terms, run the following in this directory with YOUR_GIT_URL replaced.

```sh
git init -b main
git add .
git commit -m "Add Route Atlas rule builder"
git remote add origin YOUR_GIT_URL
git push -u origin main
```

## Builder URL and published files

Example builder query (also accepts repeated set parameters or bare geoip-ir and geosite-ir keys)

```text
?country=ir&set=geoip-ir&set=geosite-ir&non-repetitive=1&sort=ip-first
```

Use `non-repetitive=0` to keep overlapping source entries across groups. Set `format` to vpn, parent, sing, xray or hy. An empty selection uses `empty=1`. Selecting all local sets uses the whole country catalog. For very large selections use the download action. Custom queries are processed in the browser. GitHub Pages cannot transform query strings into new HTTP text responses.

| Relative file | Use |
|---|---|
| [v1/glinet/ir/full-iran.txt](https://saeedkefayati.github.io/route-vpn/v1/glinet/ir/full-iran.txt) | Full GL.iNet selection. The same bytes are available as full iran.txt |
| [v1/glinet/ir/full-iran-ip-first.txt](https://saeedkefayati.github.io/route-vpn/v1/glinet/ir/full-iran-ip-first.txt) | Full selection with IP ranges first |
| [v1/glinet/ir/iran-core-ip-first.txt](https://saeedkefayati.github.io/route-vpn/v1/glinet/ir/iran-core-ip-first.txt) | Exactly geoip:ir and geosite:ir with IP ranges first |
| [v1/glinet/ir/banking.txt](https://saeedkefayati.github.io/route-vpn/v1/glinet/ir/banking.txt) | Banks and payment gateways |
| [v1/glinet/ir/geosite-category-bank-ir.txt](https://saeedkefayati.github.io/route-vpn/v1/glinet/ir/geosite-category-bank-ir.txt) | One group |
| [v1/glinet/ir/parental.txt](https://saeedkefayati.github.io/route-vpn/v1/glinet/ir/parental.txt) | Domains only |
| [v1/glinet/de/geoip-de.txt](https://saeedkefayati.github.io/route-vpn/v1/glinet/de/geoip-de.txt) | Example of another country |
| [v1/sing/ir/full-iran.json](https://saeedkefayati.github.io/route-vpn/v1/sing/ir/full-iran.json) | sing-box source rule set |
| [v1/xray/ir/full-iran.json](https://saeedkefayati.github.io/route-vpn/v1/xray/ir/full-iran.json) | Xray routing fragment, requires a direct outbound |
| [v1/hy/ir/full-iran.txt](https://saeedkefayati.github.io/route-vpn/v1/hy/ir/full-iran.txt) | Hysteria 2 legacy server ACL, direct outbound |
| [locations.json](https://saeedkefayati.github.io/route-vpn/locations.json) | Windscribe region and city index |
| [windscribe-serverlist.json](https://saeedkefayati.github.io/route-vpn/windscribe-serverlist.json) | Public community snapshot when using the default source |
| [Manifest](https://saeedkefayati.github.io/route-vpn/manifest.json) and [checksums](https://raw.githubusercontent.com/saeedkefayati/route-vpn/dist/SHA256SUMS) | Source revisions, input hashes and GL.iNet file metrics |

Use [subscriptions.json](config/subscriptions.json) for global combinations and [presets.json](config/presets.json) for Iran. Each preset generates both display orders. Changing order is a readability feature and does not assign routing priority. Search and group filters narrow the displayed rows. The header checkbox changes only the visible selection. Check the Selected tab before exporting.

## Rules and limits

- The two IR tags use [Chocolate4U SRS](https://github.com/Chocolate4U/Iran-sing-box-rules/tree/rule-set) at a single commit. The 15 category tags come from [V2Fly DLC](https://github.com/v2fly/domain-list-community). Its category-ir includes other groups such as advertising, so deselecting a child does not subtract it from a parent. Sets are a union. Use only the narrow selections you need. A rule set is not a guarantee that a destination is safe.
- Outside Iran use [V2Fly GeoIP](https://github.com/v2fly/geoip) based on [DB-IP](https://db-ip.com/). GeoIP estimates location. It does not prove who operates a service. No temporary DNS answers are converted to routes.
- In the [GL.iNet text format](https://docs.gl-inet.com/router/en/4/tutorials/how_to_configure_domain_and_ip_filtering_rules_for_glinet_routers_via_an_online_text_file/) one address occupies one line. No comments, headers, schemes, wildcards, regex, standalone public suffixes or IPv6 are emitted. The general GeoSite catalog skips keyword/regex matches and ignores attributes. The report counts exclusions and duplicates separately. Root domain coverage can safely eliminate redundant children under the documented model. Deeper suffix semantics are approximate. Unsupported exact root matches are omitted. GL.iNet does not get blanket coverage for all .ir domains.
- Test a small set first. For VPN policy, select a subscription URL in the destination panel if present. Excluding the list from a VPN tunnel can route matched destinations outside the VPN. Check WAN settings, other tunnel priorities, DNS, IPv6, client encrypted DNS and the kill switch. Confirm a member and nonmember at the start and end of the file and inspect actual egress. Very large lists may exceed device limits. Firmware and capacity were not tested on physical hardware.
- The [sing-box](https://sing-box.sagernet.org/configuration/rule-set/source-format/) source file includes IPv6. Xray and Hysteria exports are configuration fragments. Xray uses separate domain and IP rules. Leading-dot suffixes are left out of those two exports. Use the Hysteria legacy file under server ACL, not as a client subscription. The application does not configure or establish VPN connections.
- The [Windscribe directory](https://github.com/tn3w/Windscribe-IPs) is a third-party public snapshot. The site offers a city search, a filtered JSON download and the complete public community JSON. These files are independent of route selection. This is not a live service check. The public file must pass a schema whitelist. If you set WINDSCRIBE_PUBLIC_URL to an authorized public HTTPS serverlist path on assets.windscribe.com, the sync exports only the location summary. Never pass tokens, account exports, private keys or cookies. Offline access and alternate hosts do not imply immunity to blocking.

## Maintenance

- `src/sync.ts` obtains and normalizes source data. `src/dat.ts` reads the V2Fly Protobuf fields with a wire reader. The offline snapshot under data is for local builds and pull-request tests. Actions refreshes public sources for each trusted publication and pushes the generated content to dist only.
- `src/engine.ts` contains the shared merge, lookup and output logic. `src/selection.ts` owns URL parsing. `src/paths.ts` maps compatible selections to static subscriptions. `src/build.ts` produces the site, manifest and offline copy. The English web UI uses local Inter and Lucide icons.
- Publication checks missing files and unexpected changes in rule counts or IPv4 coverage. See [guard.ts](src/guard.ts) for thresholds and world catalog exceptions. These checks flag changes, they do not authenticate data or detect equal-sized substitutions. Investigate failures before selecting reviewed on a manual run. Source hashes from the same publisher are integrity checks. Retain a known-good copy. To roll back, restore a trusted dist snapshot in a new commit and republish the same folder on all mirrors. Avoid force-pushes.
- `npm run discover -- "iran geosite in:readme"` and the weekly read-only workflow list candidates. Review tags, update cadence, redistribution terms, coverage and false matches. Discovery never executes external code or changes production sources. This is a curated catalog, not an index of all GitHub repositories.
- Review upstream licenses in NOTICE.txt. Some upstream lists combine third-party provider records under different terms. No separate license is granted here for those records.
