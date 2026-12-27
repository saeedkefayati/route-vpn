import type { Lists } from './dat.ts'
export type Group = Lists & { id: string; title: string; section: string; provider: string }
export type Catalog = { country: string; groups: Group[] }
export type Origin = { repo: string; ref: string; hash: string; file: string }
export type Info = {
  date: string
  origins: Origin[]
  countries: string[]
  repo: string
  mirrors: Record<string, string>
  locations: boolean
}
export const slug = (id: string) => id.replace(':', '-')
export const pretty = (key: string) =>
  key === 'world'
    ? 'All countries and services'
    : new Intl.DisplayNames('en', { type: 'region' }).of(key.toUpperCase()) || key
export const nameFor = (country: string) => (country === 'ir' ? 'iran' : country)
