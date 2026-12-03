import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ChevronDown, ChevronRight, FileText, Folder, FolderOpen, Layers, Table2 } from 'lucide-react'

const reports: [string, string, string?][] = [
  ['17696', 'Relatório de Entregas por Data/Pedido', 'Relatório de Entregas'],
  ['17738', 'Relatório de Pedidos'],
  ['20239', 'Relatório para RE'],
  ['20966', 'Programação de Entregas'],
  ['22388', 'Curva ABC de Itens de Vendas por Empresa'],
  ['23662', 'Orçamentos - Empresa, Representante, Situação', 'Orçamentos por Representante'],
  ['23743', 'Resumo dos Orçamentos'],
  ['23780', 'Resumo Orçamentos Consolidado'],
  ['24632', 'ProgramacaoDeEntregaETransportadora', 'Programação de Entregas c/ Transportadora'],
  ['24910', 'Entregas por Data - Cliente'],
  ['25147', 'Itens de Pedidos Analíticos por Cliente - Data'],
  ['26178', 'Produtos reservados para pedidos pendentes'],
  ['27218', 'Lista de OCs por Pedidos de Venda'],
  ['28317', 'Dados do Padrão do Cliente'],
  ['29371', 'Programação de Entregas - Grupo - Sub Grupo'],
  ['29795', 'Rel. Pedidos com cancelamento', 'Relatório de pedidos com cancelamento de itens'],
  [
    '29812',
    'Programação de Entregas - Emp - Grupo - Sub Grupo',
    'Programação de Entregas - Empre - Grupo - Sub Grupo',
  ],
  ['30143', 'Carteira de Pedidos'],
  ['30257', 'Programação de Entregas por Produto'],
  ['30265', 'Programação de Entregas por Produto (estoque)'],
  ['31205', 'Carteira de Pedidos (Saldos)'],
  ['32161', 'Itens de Pedidos sem Estoque para Entregar'],
  ['32223', 'Itens de Pedidos sem Estoque para Entregar (Cliente)'],
  ['32775', 'Lista de Pré-Romaneios a partir de Pedidos'],
  ['33320', 'Listagem de Pedidos gerados por Orçamentos'],
  ['33802', 'Verificação de Descontos Concedidos em Pedidos'],
  ['36581', 'Programação de Entregas (Físico)'],
  ['39254', 'Relatório de Aprovação de Pedidos'],
  ['39443', 'Conferência Simplificada de Pedidos (c/Vendedor)'],
  ['43116', 'Programação de Entregas por Forno e Data Entrega Ped (estoque)'],
  ['45775', 'Saldo de Pedidos Lastreado por Estoque'],
  ['48473', 'Conferência Simplificada de Pedidos'],
  ['49105', 'Relatório de Comissão por Faturamento'],
  ['49184', 'Etiquetas com Endereço de Clientes para Caixas'],
]

type Branch = string | { name: string; children: Branch[] }
const modules: Branch[] = [
  'Pier Tools',
  {
    name: 'Padrão',
    children: [
      'Grupo de Usuários - Padrão',
      'Grupo de Usuários - Cliente',
      'Usuários',
      {
        name: 'Sistemas',
        children: [
          'Núcleo do Sistema',
          'Controladoria',
          'Gestão de Materiais',
          'Planej. Controle Produção',
          'Gestão Financeira',
          {
            name: 'Gestão Comercial',
            children: [
              'Telemarketing',
              {
                name: 'Administração de Vendas',
                children: ['Tabelas', 'Documentos', 'Rel. Avançados', 'Cubos', 'Processos'],
              },
              'Emissão de Notas Fiscais e Faturamento',
              'Orçamento de Projetos',
              'Areco Store',
              'Exportações - Comércio Exterior',
            ],
          },
          'Recursos Humanos',
          'B2B / B2C',
          'Custos e Formação de Preços',
          'Decision Information Center (DIC)',
          'Sistemas Especialistas',
          'Tabelas Básicas e Especialistas',
          'Serviços e Assistência Técnica',
          'Automação de Escritórios',
          'Controle da Qualidade',
        ],
      },
    ],
  },
]

function ModuleTree({ items }: { items: Branch[] }) {
  return (
    <ul>
      {items.map((item) => {
        const branch = typeof item !== 'string'
        const name = branch ? item.name : item
        const selected = name === 'Rel. Avançados'
        const ItemIcon = selected ? FileText : branch ? FolderOpen : Folder
        return (
          <li key={name}>
            <span
              className={'module-label' + (selected ? ' current-module' : '')}
              aria-current={selected ? 'location' : undefined}
            >
              {branch ? <ChevronDown size={10} /> : <ChevronRight size={10} />}
              <ItemIcon size={13} />
              <span>{name}</span>
            </span>
            {branch && <ModuleTree items={item.children} />}
          </li>
        )
      })}
    </ul>
  )
}

const commands = [
  ['Novo Relatório'],
  ['Excluir Relatório'],
  ['Propriedades'],
  ['Atualizar', 'Ctrl+R'],
  ['Help', 'F1'],
  ['Edit Help', 'F2'],
]

export function ReportDesktop({ active, onProperties }: { active: boolean; onProperties: () => void }) {
  const [open, setOpen] = useState(active)
  const trigger = useRef<HTMLButtonElement>(null)
  const properties = useRef<HTMLButtonElement>(null)
  const menu = useRef<HTMLDivElement>(null)
  const viewport = useRef<HTMLDivElement>(null)
  const [above, setAbove] = useState(false)
  const visible = active && open
  useLayoutEffect(() => {
    if (!visible) return
    const row = trigger.current
    const list = viewport.current
    if (!row || !list) return
    function position() {
      if (!row || !list) return
      const bounds = list.getBoundingClientRect()
      const cell = row.getBoundingClientRect()
      if (cell.bottom > bounds.bottom - 24 || cell.top < bounds.top + 22) {
        list.scrollTop += cell.top - bounds.top - list.clientHeight / 2
      }
      const current = row.getBoundingClientRect()
      setAbove(
        bounds.bottom - current.bottom < (menu.current?.offsetHeight ?? 150) &&
          current.top - bounds.top > 150,
      )
    }
    position()
    properties.current?.focus({ preventScroll: true })
    window.addEventListener('resize', position)
    return () => window.removeEventListener('resize', position)
  }, [visible])
  useEffect(() => {
    if (!visible) return
    function dismiss(event: PointerEvent) {
      const target = event.target as Node
      if (!menu.current?.contains(target) && !trigger.current?.contains(target)) setOpen(false)
    }
    document.addEventListener('pointerdown', dismiss)
    return () => document.removeEventListener('pointerdown', dismiss)
  }, [visible])
  function closeMenu() {
    setOpen(false)
    trigger.current?.focus({ preventScroll: true })
  }

  return (
    <section className="erp-desktop" aria-label="Dicionário do ERP" aria-hidden={!active || undefined}>
      <header className="erp-title">
        <Layers size={14} />
        <span>Areco Manager · pierareco</span>
      </header>
      <div className="erp-menubar">
        {['Objetos', 'Ferramentas', 'Auxílio', 'Salvar Dicionário'].map((name) => (
          <span key={name}>{name}</span>
        ))}
      </div>
      <div className="erp-dictionary">Dicionário: pierareco</div>
      <div className="erp-panes">
        <aside className="erp-modules" aria-label="Estrutura de módulos">
          <h2>Padrão</h2>
          <div className="module-tree">
            <ModuleTree items={modules} />
          </div>
        </aside>
        <section className="erp-reports" aria-label="Relatórios Avançados">
          <h2>
            <Table2 size={12} /> Relatórios Avançados
          </h2>
          <div className="report-list-scroll" ref={viewport}>
            <table className="report-list" aria-label="Relatórios de Administração de Vendas">
              <colgroup>
                <col className="list-mark" />
                <col className="list-oid" />
                <col className="list-name" />
                <col />
              </colgroup>
              <thead>
                <tr>
                  <th aria-label="Linha selecionada" />
                  <th scope="col">OID</th>
                  <th scope="col">ReportName</th>
                  <th scope="col">ReportTitle</th>
                </tr>
              </thead>
              <tbody>
                {reports.map(([oid, name, title = name]) => {
                  const selected = oid === '30143'
                  return (
                    <tr
                      key={oid}
                      className={selected ? 'selected-report' : undefined}
                      aria-current={selected || undefined}
                      onContextMenu={
                        selected && active
                          ? (event) => {
                              event.preventDefault()
                              setOpen(true)
                            }
                          : undefined
                      }
                    >
                      <td aria-hidden="true">{selected && '▸'}</td>
                      <td>{oid}</td>
                      <td className="report-name">
                        {selected && active ? (
                          <>
                            <button
                              ref={trigger}
                              type="button"
                              className="report-trigger"
                              aria-expanded={visible}
                              aria-haspopup="menu"
                              onClick={() => setOpen(!open)}
                              onKeyDown={(event) => {
                                if (
                                  event.key === 'ContextMenu' ||
                                  (event.shiftKey && event.key === 'F10') ||
                                  event.key === 'ArrowDown'
                                ) {
                                  event.preventDefault()
                                  setOpen(true)
                                }
                              }}
                            >
                              {name}
                            </button>
                            {visible && (
                              <div
                                className={'report-menu' + (above ? ' opens-above' : '')}
                                ref={menu}
                                role="menu"
                                aria-label="Carteira de Pedidos"
                                onKeyDown={(event) => {
                                  if (event.key === 'Escape') {
                                    event.preventDefault()
                                    closeMenu()
                                  }
                                  if (event.key === 'Tab') closeMenu()
                                }}
                              >
                                {commands.map(([command, shortcut]) => (
                                  <button
                                    key={command}
                                    type="button"
                                    role="menuitem"
                                    disabled={command !== 'Propriedades'}
                                    ref={command === 'Propriedades' ? properties : undefined}
                                    onClick={() => {
                                      setOpen(false)
                                      onProperties()
                                    }}
                                  >
                                    {command}
                                    {shortcut && <kbd>{shortcut}</kbd>}
                                  </button>
                                ))}
                              </div>
                            )}
                          </>
                        ) : (
                          <span>{name}</span>
                        )}
                      </td>
                      <td>
                        <span>{title}</span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </section>
  )
}
