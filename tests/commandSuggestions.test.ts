import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { deriveSuggestedCommands, suggestedCommands, type CommandUse } from '../src/commandSuggestions.ts'
import { dates, type Rule } from '../src/report.ts'

const overdue: Rule = { client: 'Todos', due: 'overdue', pending: true }
const historyFor = (rule: Rule, usedOn = ['2026-11-11', '2026-11-18', '2026-11-25']): CommandUse[] =>
  usedOn.map((date) => ({ profile: 'ana', usedOn: date, view: { name: 'Meu acompanhamento', rule } }))

test('o histórico fictício sugere o acompanhamento semanal para o perfil e o dia correspondentes', () => {
  assert.deepEqual(suggestedCommands('ana', dates[0]), [{
    prompt: 'Mostre os pedidos atrasados',
    reason: 'Usado em 3 quartas-feiras recentes.',
    view: { name: 'Pedidos atrasados', rule: overdue },
  }])
  assert.deepEqual(suggestedCommands('ana', dates[1]), [])
  assert.deepEqual(suggestedCommands('bruno', dates[0]), [])
  assert.deepEqual(suggestedCommands('lia', dates[0]), [])
})

test('repetições no mesmo dia e consultas de outro perfil não criam um hábito semanal', () => {
  const repeated = historyFor(overdue, ['2026-11-25', '2026-11-25', '2026-11-25'])
  const anotherProfile = historyFor(overdue).map((entry) => ({ ...entry, profile: 'bruno' as const }))
  assert.deepEqual(deriveSuggestedCommands('ana', dates[0], [...repeated, ...anotherProfile]), [])
  assert.deepEqual(deriveSuggestedCommands('ana', dates[0], historyFor(overdue).slice(0, 2)), [])
})

test('a sugestão ignora o próprio dia, o futuro e usos fora da janela recente', () => {
  const irrelevant = historyFor(overdue, ['2026-12-02', '2026-12-09', '2026-11-04', '2026-10-28', '2026-10-21', 'inválida'])
  assert.deepEqual(deriveSuggestedCommands('ana', dates[0], irrelevant), [])
})

test('o agrupamento conserva todos os critérios e limita as sugestões aos hábitos mais frequentes', () => {
  const aurora = { ...overdue, client: 'Aurora' as const }
  const delivered = { ...overdue, pending: false }
  const next = { ...overdue, due: 'next5' as const }
  const usage = [
    ...historyFor(aurora),
    ...historyFor(delivered, ['2026-11-18', '2026-11-25']),
    ...historyFor(next, ['2026-11-04', '2026-11-11', '2026-11-18', '2026-11-25']),
    ...historyFor(overdue),
  ]
  const suggestions = deriveSuggestedCommands('ana', dates[0], usage)
  assert.equal(suggestions.length, 2)
  assert.deepEqual(suggestions[0].view.rule, next)
  assert.deepEqual(suggestions[1].view.rule, aurora)
  assert.ok(suggestions.every((entry) => entry.view.rule.pending))
  suggestions[0].view.rule.client = 'Vértice'
  assert.equal(next.client, 'Todos')
})
