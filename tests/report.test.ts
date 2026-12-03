import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import {
  allItems,
  chatSuggestion,
  viewFromLink,
  dates,
  defaultPrompt,
  describeQuery,
  readHash,
  selectItems,
  shareHash,
  sqlFor,
  suggest,
  type Rule,
} from '../src/report.ts'

const overdue: Rule = { client: 'Aurora', due: 'overdue', pending: true }
test('a proposta explica o prazo da entrega e conserva apenas os critérios da regra', () => {
  assert.equal(describeQuery(overdue, dates[0]),
    'Mostrar os itens de pedido do cliente Aurora com prazo de entrega anterior a 02/12/2026 e que ainda têm saldo a entregar.')
  const next = describeQuery({ ...allItems, due: 'next5' }, dates[1])
  assert.match(next, /de 03\/12\/2026 a 08\/12\/2026/)
  assert.match(next, /de todos os clientes/)
  assert.doesNotMatch(next, /do cliente|saldo/)
  assert.equal(describeQuery({ ...allItems, pending: true }, dates[0]),
    'Mostrar os itens de pedido de todos os clientes que ainda têm saldo a entregar.')
})
test('a frase do desafio produz critérios explícitos, inclusive com um erro comum', () => {
  for (const phrase of [defaultPrompt, 'Pedidos atrazados da Aurora', 'Pedidos da Aurora em atraso']) {
    assert.deepEqual(suggest(phrase), { rule: overdue })
  }
})
test('com saldo exige quantidade a entregar na interpretação, nos itens e no SQL', () => {
  const expected: Rule = { client: 'Aurora', due: 'any', pending: true }
  for (const phrase of [
    'Pedidos da Aurora com saldo',
    'Pedidos da Aurora ainda com saldo',
    'Pedidos da Aurora com saldo a entregar',
    'PEDIDOS DA AURORA COM SALDO.',
  ]) {
    const result = suggest(phrase)
    assert.deepEqual(result, { rule: expected })
    assert.ok('rule' in result)
    const rows = selectItems(result.rule, 'ana', dates[0])
    assert.equal(rows.length, 4)
    assert.ok(rows.every((item) => item.balance > 0))
    assert.ok(!rows.some((item) => item.order === '8063' && item.item === '02'))
    assert.match(describeQuery(result.rule, dates[0]), /ainda têm saldo a entregar/)
    assert.match(sqlFor(result.rule), /Item\.QtdSaldo > 0/)
  }
  assert.deepEqual(suggest('Pedidos com saldo'), {
    rule: { ...expected, client: 'Todos' },
  })
  for (const phrase of ['Pedidos sem saldo', 'Pedidos com saldo zero', 'Pedidos com saldo financeiro']) {
    assert.ok('error' in suggest(phrase))
  }
})
test('pedidos não suportados e condições contraditórias exigem correção', () => {
  for (const phrase of [
    'não atrasados da Aurora',
    'atrasados há 30 dias',
    'Cliente Acme',
    'Aurora e Orion',
    'Atrasados nos próximos 5 dias',
  ]) {
    assert.ok('error' in suggest(phrase))
  }
})
test('atraso respeita prazo estrito, cliente, saldo e unidade', () => {
  const result = selectItems(overdue, 'ana', dates[0])
  assert.deepEqual(
    result.map((r) => r.order),
    ['8041', '8050'],
  )
  assert.deepEqual(
    selectItems(overdue, 'bruno', dates[0]).map((r) => r.order),
    ['8041'],
  )
  assert.equal(selectItems(allItems, 'lia', dates[0]).length, 0)
})
test('o link reavalia a data e o perfil sem depender do armazenamento do autor', () => {
  const view = { name: 'Atrasos & entregas / Aurora', rule: overdue }
  const decoded = readHash(shareHash(view))
  assert.deepEqual(decoded, view)
  assert.deepEqual(
    selectItems(view.rule, 'bruno', dates[1]).map((r) => r.order),
    ['8041', '8058'],
  )
})
test('links inválidos, versões incompatíveis e regras desconhecidas não abrem a carteira', () => {
  const hash = shareHash({ name: 'Relatório', rule: overdue })
  for (const bad of [
    hash.replace('v=1', 'v=2'),
    hash + '&client=Orion',
    hash.replace('overdue', '__proto__'),
    hash.replace('30143', '1'),
    '#filtro?',
    '#!',
  ]) {
    assert.equal(readHash(bad), 'invalid')
  }
})
test('a janela de próximos cinco dias inclui hoje, respeita o saldo e oferece resultado vazio', () => {
  const next = suggest('Entregas da Orion nos próximos 5 dias')
  assert.ok('rule' in next)
  assert.deepEqual(
    selectItems(next.rule, 'ana', dates[0]).map((r) => r.order),
    ['8059'],
  )
  assert.deepEqual(selectItems({ ...overdue, client: 'Vértice' }, 'ana', dates[0]), [])
})

test('o chat refina por cliente sem perder o atraso e permite retirar o cliente', () => {
  const late = { ...overdue, client: 'Todos' } as const
  assert.deepEqual(chatSuggestion('Só da Aurora', late), { rule: overdue })
  for (const phrase of ['Orion', 'Pedidos da Orion', 'Só da Orion']) {
    assert.deepEqual(chatSuggestion(phrase, overdue), {
      rule: { ...overdue, client: 'Orion' },
    })
  }
  assert.deepEqual(chatSuggestion('Pedidos da Orion'), {
    rule: { client: 'Orion', due: 'any', pending: false },
  })
  assert.deepEqual(chatSuggestion('Entregas da Orion nos próximos 5 dias', overdue), {
    rule: { client: 'Orion', due: 'next5', pending: true },
  })
  for (const phrase of ['Todos os clientes', 'E todos os clientes?', 'Agora todos os clientes']) {
    assert.deepEqual(chatSuggestion(phrase, overdue), { rule: late })
  }
  for (const phrase of ['Todas as empresas', 'E todas as empresas', 'Todas as unidades']) {
    const result = chatSuggestion(phrase, overdue)
    assert.ok('error' in result)
    assert.match(result.error, /cliente/)
  }
  assert.ok('error' in chatSuggestion('e margem líquida', overdue))
})
test('todos os clientes com um cliente específico exige reformulação', () => {
  for (const phrase of [
    'Todos os clientes da Aurora',
    'Todos os clientes com pedidos da Aurora',
    'E todos os clientes da Orion',
  ]) {
    const result = chatSuggestion(phrase, overdue)
    assert.ok('error' in result)
    assert.match(result.error, /Reformule/)
  }
  assert.ok('error' in suggest('Todos os clientes da Aurora'))
})
test('um link colado precisa conter uma definição válida desta carteira', () => {
  const view = { name: 'Pedidos atrasados', rule: overdue }
  const hash = shareHash(view)
  assert.deepEqual(viewFromLink('https://erp.example/relatorios' + hash), view)
  assert.deepEqual(viewFromLink(hash), view)
  assert.equal(viewFromLink(hash.replace('30143', '30144')), null)
  assert.equal(viewFromLink('texto comum'), null)
  assert.equal(viewFromLink('javascript:alert(1)' + hash), null)
})
