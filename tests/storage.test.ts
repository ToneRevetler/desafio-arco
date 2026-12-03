import { strict as assert } from 'node:assert'
import { after, beforeEach, test } from 'node:test'
import { appendAudit, createFilterLink, history, mergeAuditRecords, resolveFilterLink, type Audit } from '../src/storage.ts'
import { shareHash, type View } from '../src/report.ts'

const originalStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
const entries = new Map<string, string>()
let rejectWrites = false
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: {
    getItem: (key: string) => entries.get(key) ?? null,
    setItem: (key: string, value: string) => {
      if (rejectWrites) throw new Error('Storage unavailable')
      entries.set(key, value)
    },
  },
})
beforeEach(() => {
  entries.clear()
  rejectWrites = false
})
after(() => {
  if (originalStorage) Object.defineProperty(globalThis, 'localStorage', originalStorage)
  else Reflect.deleteProperty(globalThis, 'localStorage')
})
const view: View = {
  name: 'Atrasos da Aurora',
  rule: { client: 'Aurora', due: 'overdue', pending: true },
}

test('o endereço curto preserva nome e critérios e reutiliza a mesma definição', () => {
  const link = createFilterLink(view)
  assert.ok(link)
  assert.match(link, /^https:\/\/areco\.example\/f\/[a-zA-Z0-9]{8,12}$/)
  assert.deepEqual(resolveFilterLink(link), view)
  assert.equal(createFilterLink(view), link)
  const other = { ...view, rule: { ...view.rule, client: 'Orion' as const } }
  const otherLink = createFilterLink(other)
  assert.ok(otherLink)
  assert.notEqual(otherLink, link)
  assert.deepEqual(resolveFilterLink(otherLink), other)
})

test('endereços desconhecidos ou alterados e registros inválidos exigem um link válido', () => {
  const link = createFilterLink(view)!
  for (const invalid of [
    link.replace('areco.example', 'other.example'),
    link + '?modified=1',
    link + '#unknown',
    'https://areco.example/f/unknown00',
    'https://areco.example/f/invalid',
    'javascript:alert(1)',
  ]) assert.equal(resolveFilterLink(invalid), null)
  entries.set('areco.proto.v1.filterLinks', JSON.stringify([{ code: link.split('/').at(-1), view: {} }]))
  assert.equal(resolveFilterLink(link), null)
})

test('links antigos continuam válidos e falha de armazenamento não confirma geração', () => {
  const original = 'https://erp.example/relatorios' + shareHash(view)
  assert.deepEqual(resolveFilterLink(original), view)
  rejectWrites = true
  assert.equal(createFilterLink(view), null)
  assert.equal(resolveFilterLink('https://areco.example/f/unknown00'), null)
})

function auditEvent(id: string, second: number, detail = id): Audit {
  return {
    id,
    actor: 'ana',
    when: new Date(Date.UTC(2026, 11, 3, 10, 0, second)).toISOString(),
    action: 'Abriu filtro salvo',
    detail,
  }
}

test('a falha de armazenamento preserva eventos consecutivos no histórico da sessão', () => {
  const original = auditEvent('original', 0)
  entries.set('areco.proto.v1.history', JSON.stringify([original]))
  rejectWrites = true
  const first = appendAudit(history(), auditEvent('first', 1))
  const second = appendAudit(first.entries, auditEvent('second', 2))
  assert.equal(first.persisted, false)
  assert.equal(second.persisted, false)
  assert.deepEqual(second.entries.map((entry) => entry.id), ['second', 'first', 'original'])
  assert.deepEqual(history(), [original])
})

test('ao recuperar o armazenamento o histórico reúne os eventos locais e os persistidos', () => {
  rejectWrites = true
  const local = appendAudit([], auditEvent('local', 1))
  entries.set('areco.proto.v1.history', JSON.stringify([auditEvent('external', 2)]))
  rejectWrites = false
  const restored = appendAudit(local.entries, auditEvent('restored', 3))
  assert.equal(restored.persisted, true)
  assert.deepEqual(restored.entries.map((entry) => entry.id), ['restored', 'external', 'local'])
  assert.deepEqual(history(), restored.entries)
})

test('a mesclagem remove duplicados, preserva o registro em memória e limita os 200 mais recentes', () => {
  const persisted = Array.from({ length: 205 }, (_, index) => auditEvent(String(index), index))
  const current = [auditEvent('204', 204, 'Registro atualizado na sessão')]
  const merged = mergeAuditRecords(current, persisted)
  assert.equal(merged.length, 200)
  assert.equal(new Set(merged.map((entry) => entry.id)).size, 200)
  assert.equal(merged[0].detail, 'Registro atualizado na sessão')
  assert.equal(merged[0].id, '204')
  assert.equal(merged[199].id, '5')
})
