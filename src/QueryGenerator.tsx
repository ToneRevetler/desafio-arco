import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { Database, LockKeyhole, Sparkles, X } from 'lucide-react'
import { PropertyField } from './PropertyField'
import { baseConditions, queryFields, queryName, sortFields, tableLinks } from './queryDefinition'
import { extraConditions, sqlFor, type Rule } from './report'

const tabs = [
  'Resultado',
  'Tabelas',
  'Relacionamentos',
  'Campos',
  'Filtros',
  'Grupos',
  'Filtro de Grupos',
  'Ordenação',
  'Agrupamento de Filtros',
  'Lista de Consultas para UNION',
] as const
type TabName = (typeof tabs)[number]

function DataGrid({
  headers,
  rows,
  empty,
  label,
}: {
  headers: string[]
  rows: string[][]
  empty?: string
  label: string
}) {
  return (
    <div className="q-grid-wrap">
      <table aria-label={label} className="q-grid">
        <thead>
          <tr>
            {headers.map((h) => (
              <th key={h} scope="col">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>
              {row.map((cell, j) => (
                <td key={j}>{cell}</td>
              ))}
            </tr>
          ))}
          {!rows.length && (
            <tr>
              <td colSpan={headers.length} className="q-empty">
                {empty}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}

function QueryDetails() {
  return (
    <section className="q-section" aria-label="Dados da consulta">
      <h2>Dados da Consulta</h2>
      <div className="q-details">
        <div className="q-properties">
          <div className="q-oid">
            <PropertyField label="OID Consulta" value="30093" />
          </div>
          <PropertyField label="Nome Consulta" value={queryName} />
          <PropertyField label="Descrição" value={queryName} multiline />
          <div className="q-type">
            <PropertyField
              label="Tipo da Consulta"
              value="Consulta Padrão (Relatórios e Processos diversos)"
            />
            <PropertyField label="Nome da View" />
          </div>
          <PropertyField label="Consulta CTE" value="0" />
          <PropertyField label="Recursividade CTE" value="0" />
        </div>
        <div className="q-dependency">
          <h3>Locais dependentes desta consulta</h3>
          <DataGrid
            headers={['Tipo', 'OID', 'Descrição']}
            rows={[['Relatório', '30143', 'Carteira de Pedidos']]}
            label="Dependências da consulta"
          />
        </div>
      </div>
    </section>
  )
}

function Filters({ rule }: { rule: Rule }) {
  return (
    <section className="q-section q-alt">
      <h2>Filtros (WHERE)</h2>
      <div className="q-tree">
        <h3>Operador AND</h3>
        <ul>
          {[...baseConditions, ...extraConditions(rule)].map((row) => (
            <li key={row}>{row}</li>
          ))}
        </ul>
      </div>
    </section>
  )
}

function ConfigTab({ tab }: { tab: Exclude<TabName, 'Resultado' | 'Filtros'> }) {
  if (tab === 'Tabelas')
    return (
      <>
        <section className="q-section">
          <h2>Tabela Principal</h2>
          <div className="q-table-properties">
            <PropertyField label="OID" value="171" />
            <PropertyField label="Tabela" value="Pedidos" />
            <PropertyField label="Descrição" value="Pedidos de Venda" />
            <PropertyField label="Alias" value="Pedidos" />
          </div>
        </section>
        <section className="q-section q-alt">
          <h2>Tabelas Auxiliares</h2>
          <DataGrid
            headers={['Tabela', 'Alias']}
            rows={tableLinks.map((t) => [t.table, t.alias])}
            label="Tabelas auxiliares"
          />
        </section>
      </>
    )
  if (tab === 'Relacionamentos')
    return (
      <section className="q-section q-alt">
        <h2>Editor de Relacionamentos (JOINS)</h2>
        <DataGrid
          headers={['Ordem', 'Tipo Join', 'Tabela Esquerda', 'Tabela Direita', 'Operador Lógico']}
          rows={tableLinks.map((t, i) => [String(10 * i + 10), 'INNER JOIN', t.alias, t.parent, 'AND'])}
          label={tab}
        />
      </section>
    )
  if (tab === 'Campos')
    return (
      <section className="q-section q-alt">
        <h2>Lista de Campos</h2>
        <DataGrid
          headers={['Ordem', 'Função SQL', 'Tabela', 'Campo']}
          rows={queryFields.map(([table, field], i) => [String(10 * i + 10), 'Nenhuma', table, field])}
          label={tab}
        />
      </section>
    )
  if (tab === 'Ordenação')
    return (
      <section className="q-section q-alt">
        <h2>Ordenação (ORDER BY)</h2>
        <DataGrid
          headers={['Ordem', 'Tabela', 'Campo', 'Direção']}
          rows={sortFields.map((key, i) => [String(10 * i + 10), ...key.split('.'), 'Crescente'])}
          label={tab}
        />
      </section>
    )
  if (tab === 'Agrupamento de Filtros')
    return (
      <section className="q-section q-alt">
        <h2>Conjunto de filtros opcionais</h2>
        <DataGrid headers={['Descrição do grupo', 'Padrão']} rows={[['Padrão', 'Sim']]} label={tab} />
      </section>
    )
  const emptyTabs = {
    Grupos: {
      title: 'Grupos (GROUP BY)',
      headers: ['Ordem', 'Tabela', 'Campo'],
      text: 'Nenhum campo de agrupamento configurado.',
    },
    'Filtro de Grupos': {
      title: 'Filtro de Grupos (HAVING)',
      headers: ['Condição', 'Operador lógico'],
      text: 'Nenhuma condição de grupo configurada.',
    },
    'Lista de Consultas para UNION': {
      title: 'Consultas para UNION',
      headers: ['Ordem', 'OID Consulta', 'Nome da Consulta'],
      text: 'Nenhuma consulta vinculada por UNION.',
    },
  }
  const data = emptyTabs[tab]
  return (
    <section className="q-section q-alt">
      <h2>{data.title}</h2>
      <DataGrid headers={data.headers} rows={[]} empty={data.text} label={tab} />
    </section>
  )
}

export function QueryGenerator({
  canEdit,
  generated,
  rule,
  onClose,
  onGenerate,
  onAI,
}: {
  canEdit: boolean
  generated: boolean
  rule: Rule
  onClose: () => void
  onGenerate: () => void
  onAI: () => void
}) {
  const [tab, setTab] = useState<TabName>('Resultado')
  const tabStrip = useRef<HTMLDivElement>(null)
  useEffect(() => {
    tabStrip.current
      ?.querySelector<HTMLButtonElement>('[aria-selected="true"]')
      ?.focus({ preventScroll: true })
  }, [])
  const id = useId()
  const sql = generated ? sqlFor(rule) : ''
  function changeWithKeys(event: KeyboardEvent, index: number) {
    const next =
      event.key === 'Home'
        ? 0
        : event.key === 'End'
          ? tabs.length - 1
          : event.key === 'ArrowRight'
            ? (index + 1) % tabs.length
            : event.key === 'ArrowLeft'
              ? (index + tabs.length - 1) % tabs.length
              : -1
    if (next < 0) return
    event.preventDefault()
    setTab(tabs[next])
    tabStrip.current?.querySelectorAll('button')[next]?.focus()
  }
  return (
    <section className="query-window" aria-label="Gerador de Consultas">
      <header className="q-title">
        <Database size={15} />
        <h1>Gerador de Consultas</h1>
        <button
          type="button"
          className="window-dismiss"
          aria-label="Fechar gerador e voltar às propriedades"
          onClick={onClose}
        >
          <X size={14} />
        </button>
      </header>
      <div ref={tabStrip} className="q-tabs" role="tablist" aria-label="Configuração da consulta">
        {tabs.map((t, i) => (
          <button
            role="tab"
            key={t}
            id={id + 'tab' + i}
            aria-selected={t === tab}
            aria-controls={id + 'panel'}
            tabIndex={t === tab ? 0 : -1}
            onClick={() => setTab(t)}
            onKeyDown={(e) => changeWithKeys(e, i)}
          >
            {t}
          </button>
        ))}
      </div>
      <div
        className="q-panel"
        id={id + 'panel'}
        role="tabpanel"
        aria-labelledby={id + 'tab' + tabs.indexOf(tab)}
      >
        {tab === 'Resultado' ? (
          <>
            <QueryDetails />
            <section className="q-section q-operations">
              <h2>Operações</h2>
              <div className="q-commands">
                {['Novo', 'Gravar', 'Salvar Como'].map((s) => (
                  <button
                    key={s}
                    className="q-button"
                    disabled
                    title="Edição estrutural da consulta-base indisponível neste protótipo."
                  >
                    {s}
                  </button>
                ))}
                <button className="q-button" onClick={onGenerate}>
                  Gerar Consulta
                </button>
                <button className="q-button" disabled>
                  Testar Consulta
                </button>
                {canEdit && (
                  <button className="q-button q-ai" onClick={onAI}>
                    <Sparkles size={12} /> Pesquisar com IA
                  </button>
                )}
              </div>
            </section>
            <section className="q-section q-sql">
              <h2>
                <label htmlFor={id + 'sql'}>SQL Gerado</label>
              </h2>
              <textarea id={id + 'sql'} readOnly value={sql} wrap="off" spellCheck={false} />
            </section>
          </>
        ) : tab === 'Filtros' ? (
          <Filters rule={rule} />
        ) : (
          <ConfigTab tab={tab} />
        )}
      </div>
      <div className="q-status">
        <span>
          <LockKeyhole size={12} />
          Consulta-base de leitura
        </span>
        <span>OID 30093</span>
      </div>
    </section>
  )
}
