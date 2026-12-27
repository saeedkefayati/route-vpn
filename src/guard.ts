export type Stat = {
  count: number
  sha256: string
  coverage: number
  omitted: number
  removed: number
}
export function compare(previous: Record<string, Stat>, current: Record<string, Stat>) {
  const warnings = []
  const world = (data: Record<string, Stat>) =>
    Object.entries(data).filter(([path]) => path.includes('glinet/world/'))
  const before = world(previous)
  const after = world(current)
  const total = (rows: typeof before) => rows.reduce((sum, [, stat]) => sum + stat.count, 0)
  if (
    before.length &&
    (after.length < before.length * 0.95 ||
      Math.abs(total(after) - total(before)) > total(before) * 0.2)
  )
    warnings.push('world catalog')
  for (const [file, a] of Object.entries(previous)) {
    const b = current[file]
    if (file.includes('glinet/world/') && b && b.count > 0 && !a.coverage) continue
    if (
      !b ||
      Math.abs(b.count - a.count) > Math.max(2, a.count * 0.2) ||
      Math.abs(b.coverage - a.coverage) > a.coverage * 0.1
    )
      warnings.push(file)
  }
  if (warnings.length)
    throw Error('Review changed counts or IP coverage before publishing: ' + warnings.join(', '))
}
