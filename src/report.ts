import { baseConditions, queryFields, sortFields, tableLinks } from './queryDefinition.ts'
export const clients = ['Aurora', 'Orion', 'Vértice'] as const
export type Client = (typeof clients)[number]
export const dates = ['2026-12-02', '2026-12-03'] as const
export type Day = (typeof dates)[number]
export const profiles = {
  ana: { name: 'Ana Martins', initials: 'AM', role: 'Analista', access: 'Todas as unidades' },
  bruno: { name: 'Bruno Lima', initials: 'BL', role: 'Leitor', access: 'Somente Campinas' },
  lia: { name: 'Lia Costa', initials: 'LC', role: 'Sem acesso', access: 'Sem acesso ao relatório' },
} as const
export type Profile = keyof typeof profiles
export const periods = {
  any: 'Qualquer prazo',
  overdue: 'Anterior a hoje',
  next5: 'De hoje até 5 dias à frente',
} as const
export type Rule = { client: Client | 'Todos'; due: keyof typeof periods; pending: boolean }
export const allItems: Rule = { client: 'Todos', due: 'any', pending: false }
export type Item = {
  order: string
  item: string
  product: string
  client: Client
  branch: string
  due: string
  balance: number
}
export const items: Item[] = [
  {
    order: '8041',
    item: '01',
    product: 'Conjunto de fixação',
    client: 'Aurora',
    branch: 'Campinas',
    due: '2026-11-27',
    balance: 8,
  },
  {
    order: '8043',
    item: '01',
    product: 'Perfil de alumínio',
    client: 'Orion',
    branch: 'Valinhos',
    due: '2026-11-30',
    balance: 12,
  },
  {
    order: '8050',
    item: '02',
    product: 'Suporte de montagem',
    client: 'Aurora',
    branch: 'Valinhos',
    due: '2026-12-01',
    balance: 4,
  },
  {
    order: '8052',
    item: '01',
    product: 'Cabo de alimentação',
    client: 'Vértice',
    branch: 'Campinas',
    due: '2026-12-01',
    balance: 0,
  },
  {
    order: '8058',
    item: '01',
    product: 'Trilho de montagem',
    client: 'Aurora',
    branch: 'Campinas',
    due: '2026-12-02',
    balance: 3,
  },
  {
    order: '8059',
    item: '01',
    product: 'Painel de comando',
    client: 'Orion',
    branch: 'Campinas',
    due: '2026-12-03',
    balance: 6,
  },
  {
    order: '8061',
    item: '01',
    product: 'Placa de conexão',
    client: 'Vértice',
    branch: 'Valinhos',
    due: '2026-12-05',
    balance: 10,
  },
  {
    order: '8063',
    item: '01',
    product: 'Caixa de passagem',
    client: 'Aurora',
    branch: 'Campinas',
    due: '2026-12-09',
    balance: 6,
  },
  {
    order: '8063',
    item: '02',
    product: 'Tampa de proteção',
    client: 'Aurora',
    branch: 'Campinas',
    due: '2026-11-28',
    balance: 0,
  },
]
export const defaultPrompt = 'Mostre os pedidos atrasados da Aurora.'
export function dateLabel(value: string, year = false) {
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: 'short',
    ...(year ? { year: 'numeric' } : {}),
    timeZone: 'UTC',
  }).format(new Date(value + 'T12:00:00Z'))
}
export function situation(item: Item, day: Day) {
  if (!item.balance) return 'Entregue'
  if (item.due < day) return 'Em atraso'
  return item.due === day ? 'Vence hoje' : 'No prazo'
}
function endOfDeliveryWindow(day: Day) {
  const end = new Date(day + 'T12:00:00Z')
  end.setUTCDate(end.getUTCDate() + 5)
  return end.toISOString().slice(0, 10)
}
export function describeQuery(rule: Rule, day: Day) {
  const formatDay = (value: string) => value.split('-').reverse().join('/')
  let description = 'Mostrar os itens de pedido'
  description += rule.client === 'Todos' ? ' de todos os clientes' : ' do cliente ' + rule.client
  if (rule.due === 'overdue') description += ' com prazo de entrega anterior a ' + formatDay(day)
  if (rule.due === 'next5')
    description += ' com entrega prevista de ' + formatDay(day) + ' a ' + formatDay(endOfDeliveryWindow(day))
  if (rule.pending)
    description += rule.due === 'any' ? ' que ainda têm saldo a entregar' : ' e que ainda têm saldo a entregar'
  return description + '.'
}
export function selectItems(rule: Rule, profile: Profile, day: Day) {
  const until = endOfDeliveryWindow(day)
  const visible = items.filter((item) => {
    if (profile === 'lia' || (profile === 'bruno' && item.branch !== 'Campinas')) return false
    if (rule.client !== 'Todos' && item.client !== rule.client) return false
    if (rule.pending && item.balance <= 0) return false
    if (rule.due === 'overdue' && item.due >= day) return false
    if (rule.due === 'next5' && (item.due < day || item.due > until)) return false
    return true
  })
  // The fixture uses two companies in branch order and one financial history.
  return visible.sort(
    (a, b) =>
      a.branch.localeCompare(b.branch) || a.due.localeCompare(b.due) || a.order.localeCompare(b.order),
  )
}
export type Suggestion = { rule: Rule } | { error: string }
const normalize = (input: string) =>
  input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
const vocabulary = new Set(
  'quero ver me mostre mostrar busque buscar liste listar filtre filtrar traga quais sao somente apenas por favor um uma os as o a de da do das dos para com que e tem estao ainda nos nas no na em pedidos pedido itens item entregas entrega entregar faltam faltando cliente clientes todos todas atraso atrasado atrasada atrasados atrasadas atrazados atrazadas atrasadso vencidos vencidas pendentes pendente abertos aberto abertas aberta saldo quantidade proximos proximas 5 cinco dias dia ate hoje aurora orion vertice'.split(
    ' ',
  ),
)
export function suggest(text: string): Suggestion {
  const words = normalize(text)
    .replace(/[.,?!]/g, ' ')
    .trim()
    .split(/\s+/)
  if (words.some((word) => !vocabulary.has(word)))
    return {
      error:
        'Há uma condição que a demonstração não reconhece. Use cliente, atraso, saldo a entregar ou entregas nos próximos 5 dias.',
    }
  const sentence = words.join(' ')
  const named = clients.filter((client) => words.includes(normalize(client)))
  if (named.length > 1) return { error: 'Escolha um cliente por filtro ou peça todos os clientes.' }
  if (named.length && /\btodos os clientes\b/.test(sentence))
    return { error: 'Você indicou todos os clientes e um cliente específico. Reformule escolhendo uma dessas opções.' }
  const late = /\b(atraso|atrasad\w*|atrazad\w*|vencid\w*)\b/.test(sentence)
  const next = /\bproxim[oa]s? (5|cinco) dias\b/.test(sentence)
  if (late && next)
    return {
      error:
        'Os dois períodos são diferentes. Escolha pedidos atrasados ou entregas nos próximos 5 dias.',
    }
  if (/\b(hoje|dias?|5|cinco|ate)\b/.test(sentence) && !next)
    return {
      error: 'Para pesquisar um período nesta demonstração, use “atrasados” ou “próximos 5 dias”.',
    }
  const pending = /\b(pendentes?|abert[oa]s?|por entregar|a entregar|com saldo)\b/.test(sentence)
  if (!late && !next && !pending && !named.length)
    return { error: 'Quais pedidos você quer encontrar? Experimente “mostre os pedidos atrasados”.' }
  return {
    rule: {
      client: named[0] ?? 'Todos',
      due: late ? 'overdue' : next ? 'next5' : 'any',
      pending: late || next || pending,
    },
  }
}
export function labels(rule: Rule): string[] {
  return [
    rule.client !== 'Todos' ? rule.client : '',
    rule.due === 'overdue' ? 'Prazo vencido' : rule.due === 'next5' ? 'Próximos 5 dias' : '',
    rule.pending ? 'Com saldo a entregar' : '',
  ].filter(Boolean)
}
export function ruleName(rule: Rule) {
  const start =
    rule.due === 'overdue' && rule.pending
      ? 'Pedidos atrasados'
      : rule.due === 'overdue'
        ? 'Itens com prazo vencido'
        : rule.due === 'next5'
          ? 'Entregas nos próximos 5 dias'
          : rule.pending
            ? 'Pedidos pendentes'
            : 'Carteira de pedidos'
  return rule.client === 'Todos' ? start : start + ' da ' + rule.client
}
export function validRule(value: unknown): value is Rule {
  if (!value || typeof value !== 'object') return false
  const r = value as Partial<Rule>
  return (
    (r.client === 'Todos' || clients.some((c) => c === r.client)) &&
    Object.hasOwn(periods, String(r.due)) &&
    typeof r.pending === 'boolean'
  )
}
export type View = { name: string; rule: Rule }
export function validView(value: unknown): value is View {
  if (!value || typeof value !== 'object') return false
  const view = value as Partial<View>
  return (
    typeof view.name === 'string' && !!view.name.trim() && view.name.length <= 80 && validRule(view.rule)
  )
}
export function shareHash(view: View) {
  const params = new URLSearchParams({
    v: '1',
    report: '30143',
    name: view.name,
    client: view.rule.client,
    due: view.rule.due,
    pending: view.rule.pending ? '1' : '0',
  })
  return '#filtro?' + params.toString()
}
export function readHash(hash: string): View | 'invalid' | null {
  if (!hash || hash === '#') return null
  if (!hash.startsWith('#filtro?') || hash.length > 1200) return 'invalid'
  const params = new URLSearchParams(hash.slice('#filtro?'.length))
  const keys = ['v', 'report', 'name', 'client', 'due', 'pending']
  if ([...params.keys()].length !== keys.length || keys.some((key) => params.getAll(key).length !== 1))
    return 'invalid'
  if (
    params.get('v') !== '1' ||
    params.get('report') !== '30143' ||
    !['1', '0'].includes(params.get('pending') ?? '')
  )
    return 'invalid'
  const value = {
    name: params.get('name'),
    rule: {
      client: params.get('client'),
      due: params.get('due'),
      pending: params.get('pending') === '1',
    },
  }
  return validView(value) ? value : 'invalid'
}

export function extraConditions(rule: Rule) {
  const parts: string[] = []
  if (rule.client !== 'Todos') parts.push('Cliente.Nome = :cliente')
  if (rule.due === 'overdue') parts.push('Item.dt_LimiteEntrega < :hoje')
  if (rule.due === 'next5') parts.push('Item.dt_LimiteEntrega BETWEEN :hoje AND :fim')
  if (rule.pending) parts.push('Item.QtdSaldo > 0')
  return parts
}
export function sqlFor(rule: Rule) {
  const fields = queryFields.map(([table, field]) => table + '.' + field + ' AS ' + table + '_' + field)
  const joins = tableLinks.map(
    ({ table, alias, on }) => 'INNER JOIN ' + table + ' AS ' + alias + ' ON ' + on,
  )
  return [
    'SELECT ' + fields.join(',\n       '),
    'FROM Pedidos',
    ...joins,
    'WHERE ' + [...baseConditions, ...extraConditions(rule)].join('\n  AND '),
    'ORDER BY ' + sortFields.join(', '),
  ].join('\n')
}

// A shared filter is data. Opening it here never navigates to the pasted address.
export function viewFromLink(input: string): View | null {
  const text = input.trim()
  let hash = text
  if (!text.startsWith('#')) {
    try {
      const url = new URL(text)
      if (!['https:', 'http:', 'file:'].includes(url.protocol)) return null
      hash = url.hash
    } catch {
      return null
    }
  }
  const view = readHash(hash)
  return view && view !== 'invalid' ? view : null
}

export function chatSuggestion(input: string, previous?: Rule): Suggestion {
  if (!previous) return suggest(input)
  const text = normalize(input)
  const allClients = /\btodos os clientes\b/.test(text)
  const followUp =
    /^(?:e |so |somente |apenas |agora |inclua |considere |da |do |para |todos os clientes)/.test(
      text,
    )
  const remainder = followUp
    ? text.replace(/^(?:(?:e|so|agora|inclua|considere)\s+)+/, '')
    : text
  if (/^(?:(?:para|somente|apenas)\s+)*todos os clientes[.!?]?$/.test(remainder)) {
    return { rule: { ...previous, client: 'Todos' } }
  }
  const result = suggest(remainder)
  if ('error' in result) return result
  const clientOnly = result.rule.client !== 'Todos' && result.rule.due === 'any' && !result.rule.pending
  if (!followUp && !clientOnly) return result
  return {
    rule: {
      client: allClients
        ? 'Todos'
        : result.rule.client === 'Todos'
          ? previous.client
          : result.rule.client,
      due: result.rule.due === 'any' ? previous.due : result.rule.due,
      pending: previous.pending || result.rule.pending,
    },
  }
}
