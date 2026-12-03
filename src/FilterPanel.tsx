import { useEffect, useRef, useState, type FormEvent } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Bookmark,
  Check,
  ChevronDown,
  FileText,
  Link2,
  LoaderCircle,
  MessageSquareText,
  Sparkles,
  X,
} from 'lucide-react'
import {
  chatSuggestion,
  dateLabel,
  describeQuery,
  labels,
  ruleName,
  selectItems,
  suggest,
  type Day,
  type Profile,
  type Rule,
  type View,
} from './report'
import { recentCommands, rememberCommand, resolveFilterLink } from './storage'
import { suggestedCommands } from './commandSuggestions'
import { Orders } from './ui'
import './query-assist.css'

const teamExamples = [
  'Mostre os pedidos atrasados',
  'Entregas nos próximos 5 dias',
  'Pedidos com saldo a entregar',
]
type Turn = { request: string; reply: string; view?: View }
type Props = {
  current: Rule
  profile: Profile
  day: Day
  saved: View[]
  saveNotice: string
  onApply: (rule: Rule) => void
  onSave: (view: View) => void
  onShare: (view: View) => void
  onImport: (view: View) => void
}

export function FilterPanel({ current, profile, day, saved, saveNotice, onApply, onSave, onShare, onImport }: Props) {
  const [screen, setScreen] = useState<'chat' | 'preview'>('chat')
  const [turns, setTurns] = useState<Turn[]>([])
  const [pending, setPending] = useState<{ request: string; context: Rule } | null>(null)
  const [draft, setDraft] = useState('')
  const [selected, setSelected] = useState<View | null>(null)
  const [showLink, setShowLink] = useState(false)
  const [linkText, setLinkText] = useState('')
  const [linkError, setLinkError] = useState('')
  const field = useRef<HTMLTextAreaElement>(null)
  const linkField = useRef<HTMLInputElement>(null)
  const transcript = useRef<HTMLDivElement>(null)
  const previewTitle = useRef<HTMLHeadingElement>(null)
  const contextual = suggestedCommands(profile, day)
  const entries = [...saved, ...recentCommands(profile)]
  const personal = entries.filter(
      (entry, index) =>
        entries.findIndex(
          (other) =>
            other.name === entry.name &&
            other.rule.client === entry.rule.client &&
            other.rule.due === entry.rule.due &&
            other.rule.pending === entry.rule.pending,
        ) === index,
    )
  const latest = turns[turns.length - 1]?.view
  const rows = screen === 'preview' && latest ? selectItems(latest.rule, profile, day) : []

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      if (screen === 'chat') (showLink ? linkField.current : field.current)?.focus()
      else previewTitle.current?.focus()
    })
    return () => cancelAnimationFrame(id)
  }, [screen, showLink])
  useEffect(() => {
    if (screen === 'chat' && transcript.current)
      transcript.current.scrollTop = transcript.current.scrollHeight
  }, [turns, pending, screen])

  useEffect(() => {
    if (!pending) return
    // Brief simulated latency makes the interpretation state visible in the local prototype.
    const timer = window.setTimeout(() => {
      const { request, context } = pending
      const result = chatSuggestion(request, context)
      const turn: Turn = 'error' in result
        ? { request, reply: result.error }
        : {
            request,
            reply: describeQuery(result.rule, day),
            view: { name: ruleName(result.rule), rule: result.rule },
          }
      setTurns((old) => [...old, turn])
      setPending(null)
    }, 650)
    return () => window.clearTimeout(timer)
  }, [pending, day])

  function choose(text: string, view: View | null = null) {
    setShowLink(false)
    setSelected(view)
    setDraft(text)
    field.current?.focus()
  }
  function addResult(request: string, view: View) {
    const reply = describeQuery(view.rule, day)
    setTurns((old) => [...old, { request, reply, view }])
    setDraft('')
    setSelected(null)
    field.current?.focus()
  }
  function importLink(value: string) {
    const view = resolveFilterLink(value)
    if (!view) return false
    addResult('Usar o filtro compartilhado “' + view.name + '”', view)
    onImport(view)
    setLinkText('')
    setLinkError('')
    setShowLink(false)
    return true
  }
  function send(event: FormEvent) {
    event.preventDefault()
    const text = draft.trim()
    if (!text || pending) return
    if (selected) {
      addResult(text, selected)
      return
    }
    if (/^(https?:|file:|#filtro)/i.test(text)) {
      if (!importLink(text)) {
        setTurns((old) => [
          ...old,
          {
            request: text,
            reply:
              'Esse link não contém um filtro válido da Carteira de Pedidos. Cole novamente o link compartilhado.',
          },
        ])
        setDraft('')
      }
      return
    }
    const context = [...turns].reverse().find((turn) => turn.view)?.view?.rule ?? current
    setShowLink(false)
    setDraft('')
    setPending({ request: text, context })
    field.current?.focus()
  }
  function applyLatest() {
    if (!latest || pending) return
    const phrase = turns[turns.length - 1].request
    const parsed = suggest(phrase)
    const standalone =
      phrase.length <= 80 && 'rule' in parsed &&
      parsed.rule.client === latest.rule.client && parsed.rule.due === latest.rule.due &&
      parsed.rule.pending === latest.rule.pending
    rememberCommand(profile, standalone ? { ...latest, name: phrase } : latest)
    onApply(latest.rule)
  }

  if (screen === 'preview' && latest) {
    return (
      <div className="ai-review">
        {saveNotice && <p className="ai-save-notice" role="status"><Check size={14} aria-hidden="true" />{saveNotice}</p>}
        <div className="ai-review-head">
          <FileText size={19} aria-hidden="true" />
          <div>
            <h3 ref={previewTitle} tabIndex={-1}>
              Prévia da Carteira de Pedidos
            </h3>
            <p>{labels(latest.rule).join(' · ') || 'Carteira completa'}</p>
          </div>
          <span>
            {rows.length} {rows.length === 1 ? 'item' : 'itens'}
          </span>
        </div>
        <div className="assist-results">
          {rows.length ? (
            <Orders rows={rows} day={day} />
          ) : (
            <p className="assist-empty">Nenhum item encontrado com esses critérios.</p>
          )}
        </div>
        <div className="ai-preview-note">Dados simulados · {dateLabel(day, true)}</div>
        <div className="ai-review-actions">
          <div className="ai-filter-tools">
            <button type="button" className="ai-action-text" onClick={() => onSave(latest)}>
              <Bookmark size={14} /> Salvar filtro
            </button>
            <button type="button" className="ai-action-text" onClick={() => onShare(latest)}>
              <Link2 size={14} /> Gerar link do filtro
            </button>
          </div>
          <button type="button" className="q-button" onClick={() => setScreen('chat')}>
            <ArrowLeft size={12} /> Voltar ao chat
          </button>
          <button type="button" className="q-button ai-primary" onClick={applyLatest}>
            Aplicar à consulta
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="ai-chat-layout">
      <section className="ai-chat-pane" aria-label="Conversa sobre a Carteira de Pedidos">
        <div className="ai-chat-context">
          <FileText size={15} aria-hidden="true" />
          <span>Carteira de Pedidos</span>
        </div>
        {saveNotice && <p className="ai-save-notice" role="status"><Check size={14} aria-hidden="true" />{saveNotice}</p>}
        <div
          ref={transcript}
          className="ai-transcript"
          role="log"
          aria-label="Mensagens"
          aria-live="polite"
        >
          <div className="ai-intro">
            <MessageSquareText size={19} aria-hidden="true" />
            <div>
              <h3>Quais pedidos você quer consultar?</h3>
              <p>
                Peça pedidos atrasados, com saldo a entregar ou entregas dos próximos 5 dias.
                Você também pode indicar o cliente.
              </p>
            </div>
          </div>
          {turns.map((turn, i) => (
            <div className="ai-turn" key={i}>
              <p className="ai-user-msg">
                <span className="sr-only">Você: </span>
                {turn.request}
              </p>
              <div className="ai-reply">
                <MessageSquareText size={14} aria-hidden="true" />
                <div>
                  {turn.view ? (
                    <>
                      <p className="ai-readback-label">Consulta proposta</p>
                      <blockquote>“{turn.reply}”</blockquote>
                    </>
                  ) : <p>{turn.reply}</p>}
                  {turn.view && i === turns.length - 1 && !pending && (
                    <>
                    <div className="ai-turn-actions">
                      <button type="button" className="ai-preview-open" onClick={() => setScreen('preview')}>
                        Ver prévia <ArrowRight size={13} />
                      </button>
                      <button type="button" className="ai-primary" onClick={applyLatest}>
                        Aplicar à consulta
                      </button>
                    </div>
                    <div className="ai-filter-tools">
                      <button type="button" className="ai-action-text" onClick={() => onSave(turn.view!)}>
                        <Bookmark size={13} /> Salvar filtro
                      </button>
                      <button type="button" className="ai-action-text" onClick={() => onShare(turn.view!)}>
                        <Link2 size={13} /> Gerar link do filtro
                      </button>
                    </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}
          {pending && (
            <div className="ai-turn">
              <p className="ai-user-msg">{pending.request}</p>
              <p className="ai-thinking"><LoaderCircle size={14} aria-hidden="true" />Interpretando seu pedido…</p>
            </div>
          )}
        </div>
        <div className="ai-compose-area">
          {showLink ? (
            <form
              className="ai-import"
              onSubmit={(event) => {
                event.preventDefault()
                if (!importLink(linkText)) setLinkError('Use um link de filtro da Carteira de Pedidos.')
              }}
            >
              <label htmlFor="ai-link">Link de filtro compartilhado</label>
              <div>
                <input
                  id="ai-link"
                  ref={linkField}
                  value={linkText}
                  onChange={(e) => {
                    setLinkText(e.target.value)
                    setLinkError('')
                  }}
                  placeholder="Cole o link recebido"
                  maxLength={3400}
                />
                <button className="q-button" disabled={!linkText.trim()}>
                  Usar link
                </button>
                <button
                  className="ai-icon"
                  type="button"
                  onClick={() => setShowLink(false)}
                  aria-label="Fechar campo de link"
                >
                  <X size={15} />
                </button>
              </div>
              {linkError && (
                <p className="assist-error" role="alert">
                  {linkError}
                </p>
              )}
            </form>
          ) : null}
          <form className="ai-composer" onSubmit={send}>
            <textarea
              aria-label="Mensagem para o assistente"
              ref={field}
              value={draft}
              onChange={(e) => {
                setDraft(e.target.value)
                setSelected(null)
              }}
              maxLength={1500}
              rows={2}
              placeholder="Escreva sua mensagem…"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault()
                  e.currentTarget.form?.requestSubmit()
                }
              }}
            />
            <div className="ai-compose-toolbar">
              <button
                type="button"
                className="ai-action-text"
                aria-expanded={showLink}
                disabled={!!pending}
                onClick={() => setShowLink(!showLink)}
              >
                <Link2 size={14} /> Usar link de filtro
              </button>
              <button type="submit" className="ai-send" disabled={!draft.trim() || !!pending}>
                Enviar <ArrowUp size={14} />
              </button>
            </div>
          </form>
        </div>
      </section>
      <aside className="ai-command-rail" aria-label="Filtros sugeridos">
        <h3>
          <Bookmark size={13} /> Filtros sugeridos
        </h3>
        {contextual.length > 0 && (
          <section className="ai-command-group ai-habit-group" aria-label="Sugestões">
            <h4><Sparkles size={12} aria-hidden="true" /> Sugestões</h4>
            {contextual.map((command) => (
              <div key={command.prompt}>
                <button type="button" onClick={() => choose(command.prompt, command.view)}>
                  {command.prompt}
                  <ArrowLeft size={12} />
                </button>
              </div>
            ))}
          </section>
        )}
        <div className="ai-command-group">
          <h4>Exemplos da equipe</h4>
          {teamExamples.map((command) => (
            <button type="button" key={command} onClick={() => choose(command)}>
              {command}
              <ArrowLeft size={12} />
            </button>
          ))}
        </div>
        <details className="ai-command-group" open={personal.length > 0 || undefined}>
          <summary>
            Meus comandos <ChevronDown size={12} />
          </summary>
          {personal.length ? (
            personal.map((view, i) => (
              <button key={i} type="button" onClick={() => choose(view.name, view)}>
                {view.name}
                <ArrowLeft size={12} />
              </button>
            ))
          ) : (
            <p>Os filtros que você aplicar ficam disponíveis aqui.</p>
          )}
        </details>
      </aside>
    </div>
  )
}
