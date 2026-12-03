import { dateLabel, situation, type Item, type Day } from './report'

export function GeneratedReport({
  rows,
  day,
  criteria,
}: {
  rows: Item[]
  day: Day
  criteria: string[]
}) {
  return (
    <article className="ai-report-sheet">
      <div className="ai-document-heading">
        <div>
          <h3>Carteira de Pedidos</h3>
          <p>Pedidos por unidade e data de entrega</p>
        </div>
        <span>{dateLabel(day, true)}</span>
      </div>
      {criteria.length > 0 && <p className="ai-document-filter">{criteria.join(' · ')}</p>}
      <div className="ai-print-scroll">
        <table>
          <thead>
            <tr>
              {['Pedido / item', 'Cliente', 'Produto', 'Entrega', 'Saldo', 'Situação'].map((col) => (
                <th scope="col" key={col}>
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          {[...new Set(rows.map((item) => item.branch))].map((branch) => (
            <tbody key={branch}>
              <tr className="ai-report-group">
                <th colSpan={6} scope="rowgroup">
                  {branch}
                </th>
              </tr>
              {rows
                .filter((item) => item.branch === branch)
                .map((item) => (
                  <tr key={item.order + '/' + item.item}>
                    <td>
                      {item.order} / {item.item}
                    </td>
                    <td>{item.client}</td>
                    <td>{item.product}</td>
                    <td>{dateLabel(item.due)}</td>
                    <td>{item.balance} un.</td>
                    <td>{situation(item, day)}</td>
                  </tr>
                ))}
            </tbody>
          ))}
        </table>
      </div>
      {!rows.length && <p className="assist-empty">Nenhum item para os critérios aplicados.</p>}
      <footer>
        <span>Relatório 30143 · Dados simulados</span>
        <span>
          {rows.length} {rows.length === 1 ? 'item' : 'itens'}
        </span>
      </footer>
    </article>
  )
}
