import { useEffect, useId, useRef, type ReactNode } from 'react'
import { Check, Circle, Clock3, FileSearch, PackageCheck, X } from 'lucide-react'
import { dateLabel, situation, type Day, type Item } from './report'
export function Dialog({
  title,
  children,
  wide = false,
  className,
  onClose,
}: {
  title: string
  children: ReactNode
  wide?: boolean
  className?: string
  onClose: () => void
}) {
  const titleId = useId()
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current
    el?.showModal()
    return () => el?.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      className={[wide && 'wide-dialog', className].filter(Boolean).join(' ') || undefined}
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose()
      }}
    >
      <section className="dialog-content">
        <header className="flex items-center justify-between gap-3">
          <h2 id={titleId}>{title}</h2>
          <button className="icon-btn" aria-label="Fechar janela" onClick={onClose}>
            <X size={18} />
          </button>
        </header>
        {children}
      </section>
    </dialog>
  )
}
export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="empty">
      <FileSearch size={27} />
      <h3>{title}</h3>
      {children}
    </div>
  )
}
export function Orders({ rows, day }: { rows: Item[]; day: Day }) {
  return (
    <div className="table-scroll" role="region" aria-label="Itens da carteira" tabIndex={0}>
      <table className="orders">
        <thead>
          <tr>
            {['Pedido / item', 'Cliente', 'Unidade', 'Prazo de entrega', 'A entregar', 'Situação'].map(
              (h) => (
                <th key={h} scope="col">
                  {h}
                </th>
              ),
            )}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const status = situation(row, day)
            const statusClass = {
              'Em atraso': 'late',
              'Vence hoje': 'today',
              Entregue: 'done',
              'No prazo': 'on-time',
            }[status]
            const Icon = {
              'Em atraso': Clock3,
              'Vence hoje': Circle,
              Entregue: PackageCheck,
              'No prazo': Check,
            }[status]
            return (
              <tr key={row.order + row.item}>
                <td>
                  <strong className="order-id">
                    #{row.order}
                    <span> / {row.item}</span>
                  </strong>
                  <small>{row.product}</small>
                </td>
                <td>{row.client}</td>
                <td>{row.branch}</td>
                <td className="whitespace-nowrap">{dateLabel(row.due)}</td>
                <td className="qty">
                  {row.balance} <span>un.</span>
                </td>
                <td>
                  <span className={'status-tag ' + statusClass}>
                    <Icon size={12} />
                    {status}
                  </span>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
