import { validView, viewFromLink, type Profile, type View } from './report.ts'
export type Saved = View & { id: string; created: string }
export type Audit = { id: string; actor: Profile; when: string; action: string; detail: string }
export function readStored<T>(key: string, fallback: T, session = false): T {
  try {
    const storage = session ? sessionStorage : localStorage
    const data = storage.getItem('areco.proto.v1.' + key)
    return data ? JSON.parse(data) : fallback
  } catch {
    return fallback
  }
}
export function writeStored(key: string, value: unknown, session = false): boolean {
  try {
    const storage = session ? sessionStorage : localStorage
    storage.setItem('areco.proto.v1.' + key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}
export function savedViews(): Saved[] {
  const entries = readStored<unknown>('views', [])
  return Array.isArray(entries)
    ? (entries.filter(
        (v) =>
          validView(v) &&
          'id' in v &&
          typeof v.id === 'string' &&
          'created' in v &&
          typeof v.created === 'string',
      ) as Saved[])
    : []
}
export function history(): Audit[] {
  const entries = readStored<unknown>('history', [])
  if (!Array.isArray(entries)) return []
  return entries.filter(
    (v) =>
      v &&
      typeof v.id === 'string' &&
      ['ana', 'bruno', 'lia'].includes(v.actor) &&
      typeof v.when === 'string' &&
      typeof v.action === 'string' &&
      typeof v.detail === 'string',
  )
}
export function mergeAuditRecords(current: Audit[], persisted: Audit[] = history()): Audit[] {
  const byId = new Map<string, Audit>()
  for (const entry of [...persisted, ...current]) byId.set(entry.id, entry)
  return [...byId.values()]
    .sort((a, b) => b.when.localeCompare(a.when))
    .slice(0, 200)
}
export function appendAudit(
  current: Audit[],
  event: Audit,
): { entries: Audit[]; persisted: boolean } {
  const entries = mergeAuditRecords([...current, event])
  return { entries, persisted: writeStored('history', entries) }
}
export function newId() {
  return (
    globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36) + Math.random().toString(36).slice(2)
  )
}

export function recentCommands(profile: Profile): View[] {
  const entries = readStored<unknown>('commands.' + profile, [])
  return Array.isArray(entries) ? entries.filter(validView).slice(0, 5) : []
}
export function rememberCommand(profile: Profile, view: View) {
  const next = [
    view,
    ...recentCommands(profile).filter(
      (v) =>
        v.rule.client !== view.rule.client ||
        v.rule.due !== view.rule.due ||
        v.rule.pending !== view.rule.pending,
    ),
  ].slice(0, 5)
  writeStored('commands.' + profile, next)
}

type FilterLink = { code: string; view: View }
const filterLinkOrigin = 'https://areco.example'
const filterLinkCode = /^[a-zA-Z0-9]{8,12}$/

function filterLinks(): FilterLink[] {
  const entries = readStored<unknown>('filterLinks', [])
  if (!Array.isArray(entries)) return []
  return entries.filter(
    (entry): entry is FilterLink =>
      entry && typeof entry.code === 'string' && filterLinkCode.test(entry.code) && validView(entry.view),
  )
}

export function createFilterLink(view: View): string | null {
  if (!validView(view)) return null
  const entries = filterLinks()
  const existing = entries.find(
    (entry) =>
      entry.view.name === view.name &&
      entry.view.rule.client === view.rule.client &&
      entry.view.rule.due === view.rule.due &&
      entry.view.rule.pending === view.rule.pending,
  )
  if (existing) return filterLinkOrigin + '/f/' + existing.code
  let code: string
  do {
    code = newId().replace(/[^a-zA-Z0-9]/g, '').slice(0, 10)
  } while (entries.some((entry) => entry.code === code))
  if (!writeStored('filterLinks', [...entries, { code, view }])) return null
  return filterLinkOrigin + '/f/' + code
}

// Short addresses are local aliases for the demonstration, resolved without a network request.
export function resolveFilterLink(input: string): View | null {
  const original = viewFromLink(input)
  if (original) return original
  let url: URL
  try {
    url = new URL(input.trim())
  } catch {
    return null
  }
  const code = url.pathname.slice('/f/'.length)
  if (
    url.origin !== filterLinkOrigin || url.username || url.password ||
    !url.pathname.startsWith('/f/') || !filterLinkCode.test(code) || url.search || url.hash
  ) return null
  return filterLinks().find((entry) => entry.code === code)?.view ?? null
}
