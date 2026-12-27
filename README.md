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

