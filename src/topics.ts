import type { Group } from './catalog.ts'
export const topics = [
  'Social',
  'AI',
  'Finance',
  'Education',
  'Media',
  'Government',
  'Shopping',
  'Technology',
  'Networks',
  'Other',
]
export function topic(g: Group) {
  const key = g.id.split(':')[1]
  if (
    /^(category-social-media|category-forums|category-social-network)/.test(key) ||
    /^(meta|facebook|instagram|discord|twitter|tiktok|telegram|reddit|whatsapp|pinterest|linkedin|threads|bluesky|douyin|vk|kakao|line|ok|snapchat|weibo|wechat|mastodon|signal|messenger|facebook-dev|clubhouse|viber|tumblr|weixin|tencent-qq)$/.test(
      key,
    )
  )
    return 'Social'
  if (
    /^(category-ai-|openai$|anthropic$|deepseek$|perplexity$|google-gemini$|xai$|mistral$|huggingface$|aixcoder$|poe$|midjourney$)/.test(
      key,
    )
  )
    return 'AI'
  if (/bank|payment|bourse|insurance|finance|securities|paypal|stripe/.test(key)) return 'Finance'
  if (/education|scholar|mooc|coursera/.test(key)) return 'Education'
  if (/news|media|entertainment|streaming|youtube|netflix|spotify|twitch/.test(key)) return 'Media'
  if (/category-gov/.test(key)) return 'Government'
  if (/shopping|ecommerce|retail|amazon|alibaba/.test(key)) return 'Shopping'
  if (g.id.startsWith('geoip:') || /cdn|cloudflare/.test(key)) return 'Networks'
  if (/tech|dev|github|google|microsoft|apple/.test(key)) return 'Technology'
  return 'Other'
}
export function region(g: Group) {
  const key = g.id.split(':')[1]
  if (
    ['ir', 'iranserver', 'arvancloud', 'parspack', 'derakcloud', 'hosted-ir', 'ripe-ir'].includes(
      key,
    )
  )
    return 'ir'
  const code = key.startsWith('category-') ? key.match(/-(cn|ir|jp|hk|ru|uk|mm|pt|tm)$/)?.[1] : null
  if (code) return code === 'uk' ? 'gb' : code
  return 'global'
}
export function labelFor(id: string) {
  const key = id.split(':')[1]
  return (
    (
      {
        'category-social-media-ir': 'Iranian social media',
        'category-social-media-cn': 'Chinese social media',
        'category-social-media-!cn': 'Social media outside China',
        meta: 'Meta',
        twitter: 'X / Twitter',
        openai: 'OpenAI',
        facebook: 'Facebook',
        instagram: 'Instagram',
        telegram: 'Telegram',
        whatsapp: 'WhatsApp',
        linkedin: 'LinkedIn',
        youtube: 'YouTube',
        tiktok: 'TikTok',
      } as Record<string, string>
    )[key] ||
    key
      .replace(/^category-/, '')
      .replaceAll('-', ' ')
      .replace(/^./, (v) => v.toUpperCase())
  )
}
