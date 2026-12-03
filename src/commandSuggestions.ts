import { ruleName, type Day, type Profile, type View } from './report.ts'

export type CommandUse = { profile: Profile; usedOn: string; view: View }
export type SuggestedCommand = { prompt: string; reason: string; view: View }

// Fictitious usage for the demonstration, separate from the session's audit records.
const exampleUsage: CommandUse[] = ['2026-11-11', '2026-11-18', '2026-11-25'].map((usedOn) => ({
  profile: 'ana',
  usedOn,
  view: { name: 'Pedidos atrasados', rule: { client: 'Todos', due: 'overdue', pending: true } },
}))
const dayNames = ['domingos', 'segundas-feiras', 'terças-feiras', 'quartas-feiras', 'quintas-feiras', 'sextas-feiras', 'sábados']
const dayInMs = 24 * 60 * 60 * 1000

function timestamp(day: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return NaN
  const value = Date.parse(day + 'T12:00:00Z')
  return Number.isFinite(value) && new Date(value).toISOString().slice(0, 10) === day ? value : NaN
}

export function deriveSuggestedCommands(profile: Profile, day: Day, usage: readonly CommandUse[]): SuggestedCommand[] {
  const today = timestamp(day)
  const weekday = new Date(today).getUTCDay()
  const groups = new Map<string, { view: View; dates: Set<string>; latest: string }>()
  for (const entry of usage) {
    const usedAt = timestamp(entry.usedOn)
    if (
      entry.profile !== profile || !Number.isFinite(usedAt) || usedAt >= today ||
      usedAt < today - 28 * dayInMs || new Date(usedAt).getUTCDay() !== weekday
    ) continue
    const { rule } = entry.view
    const key = JSON.stringify([rule.client, rule.due, rule.pending])
    const group = groups.get(key) ?? { view: entry.view, dates: new Set<string>(), latest: entry.usedOn }
    group.dates.add(entry.usedOn)
    if (entry.usedOn > group.latest) group.latest = entry.usedOn
    groups.set(key, group)
  }
  return [...groups.values()]
    .filter((group) => group.dates.size >= 3)
    .sort((a, b) => b.dates.size - a.dates.size || b.latest.localeCompare(a.latest))
    .slice(0, 2)
    .map(({ view, dates }) => {
      const name = ruleName(view.rule)
      return {
        prompt: name === 'Pedidos atrasados' ? 'Mostre os pedidos atrasados' : name,
        reason: `Usado em ${dates.size} ${dayNames[weekday]} recentes.`,
        view: { name, rule: { ...view.rule } },
      }
    })
}

export function suggestedCommands(profile: Profile, day: Day): SuggestedCommand[] {
  return deriveSuggestedCommands(profile, day, exampleUsage)
}
