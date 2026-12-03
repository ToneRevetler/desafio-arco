import { useEffect, useRef } from 'react'
import { FileText, Link2, X } from 'lucide-react'
import { PropertyField } from './PropertyField'
import { queryName } from './queryDefinition'

const actions = [
  'Novo Relatório',
  'Teste de Impressão',
  'Editar/Criar Relatório',
  'Editar Consulta',
  'Gravar Relatório',
  'Selecionar Consulta',
  'Fechar',
  'Salvar como novo',
]

export function ReportProperties({
  onEditQuery,
  onPrint,
  onReceiveLink,
  status,
  onUndo,
  onDismiss,
}: {
  onEditQuery: () => void
  onPrint: () => void
  onReceiveLink: () => void
  status: string
  onUndo?: () => void
  onDismiss: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const initialAction = useRef<HTMLButtonElement>(null)
  const handlers: Partial<Record<string, () => void>> = {
    'Editar Consulta': onEditQuery,
    'Teste de Impressão': onPrint,
    Fechar: onDismiss,
  }
  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    initialAction.current?.focus()
    return () => element?.close()
  }, [])
  return (
    <dialog
      ref={dialog}
      className="report-properties query-window"
      aria-label="Propriedades da Carteira de Pedidos"
      onCancel={(event) => {
        event.preventDefault()
        onDismiss()
      }}
    >
      <header className="q-title">
        <FileText size={15} />
        <h1 id="prop-window">Pier Report Designer</h1>
        <button
          type="button"
          className="window-dismiss"
          aria-label="Fechar propriedades"
          onClick={onDismiss}
        >
          <X size={13} />
        </button>
      </header>
      <div className="prop-body">
        <section className="q-section">
          <h2>Dados do Relatório</h2>
          <div className="prop-fields">
            <div className="prop-ident">
              <PropertyField label="Nome" value="Carteira de Pedidos" />
              <PropertyField label="Versão" value="00000012" />
            </div>
            <PropertyField label="Título" value="Carteira de Pedidos" />
            <PropertyField label="Sub-Título" value="Pedidos por Empresa / Histórico / Data Entrega" />
            <div className="prop-query">
              <PropertyField label="Consulta" value="30093" />
              <input aria-label="Nome da consulta vinculada" readOnly value={queryName} />
            </div>
            <PropertyField label="Processo" />
            <label className="prop-choice prop-visible">
              <input type="checkbox" checked disabled />
              Visível para os usuários do sistema?
            </label>
            <PropertyField label="Coluna ABC - Valor" />
            <PropertyField label="Coluna ABC - Grupos" />
          </div>
        </section>
        <div className="prop-bottom">
          <section className="q-section prop-options">
            <h2>Opções de edição do relatório</h2>
            <div className="prop-option-grid">
              <div>
                {['Criar em branco', 'Criar layout padrão', 'Carregar Layout'].map((label, i) => (
                  <label className="prop-choice" key={label}>
                    <input type="radio" name="layout" checked={i === 2} disabled />
                    {label}
                  </label>
                ))}
              </div>
              <div>
                <label className="prop-choice">
                  <input type="checkbox" disabled />
                  Rel. Curva ABC
                </label>
                <span className="prop-orientation">Orientação</span>
                {['Retrato', 'Paisagem'].map((label, i) => (
                  <label className="prop-choice" key={label}>
                    <input type="radio" name="orientation" checked={i === 0} disabled />
                    {label}
                  </label>
                ))}
              </div>
            </div>
          </section>
          <div className="prop-actions">
            {actions.map((label) => {
              const handler = handlers[label]
              const preferred = label === (status && onUndo ? 'Teste de Impressão' : 'Editar Consulta')
              return (
                <button key={label} type="button" ref={preferred ? initialAction : undefined}
                  className={preferred ? 'q-button prop-edit' : 'q-button'} disabled={!handler} onClick={handler}>
                  {label}
                </button>
              )
            })}
          </div>
        </div>
        <div className="prop-receive">
          <button className="q-button" type="button" onClick={onReceiveLink}>
            <Link2 size={12} /> Usar link de filtro
          </button>
        </div>
        {(status || onUndo) && (
          <div className="prop-filter-status" role="status">
            {status && <span>{status}</span>}
            {onUndo && <button type="button" className="text-btn" onClick={onUndo}>Desfazer</button>}
          </div>
        )}
      </div>
    </dialog>
  )
}
