import { useEffect, useRef, useState } from 'react'
import {
  Activity,
  ArrowRight,
  Bookmark,
  Building2,
  CalendarDays,
  Check,
  Copy,
  Filter,
  Link2,
  ListFilter,
  LockKeyhole,
  MapPin,
  RotateCcw,
  ShieldCheck,
  X,
} from 'lucide-react'
import {
  allItems,
  dateLabel,
  dates,
  labels,
  profiles,
  readHash,
  ruleName,
  selectItems,
  shareHash,
  type Profile,
  type Rule,
  type View,
} from './report'
import {
  appendAudit,
  createFilterLink,
  history,
  mergeAuditRecords,
  newId,
  readStored,
  resolveFilterLink,
  savedViews,
  writeStored,
  type Saved,
} from './storage'
import { Dialog, Empty, Orders } from './ui'
import { QueryGenerator } from './QueryGenerator'
import { ReportDesktop } from './ReportDesktop'
import { ReportProperties } from './ReportProperties'
import { FilterPanel } from './FilterPanel'
import { GeneratedReport } from './GeneratedReport'

type Page = 'carteira' | 'salvos' | 'historico'
type Stage = 'catalog' | 'properties' | 'query' | 'preview' | 'report'
type Active = { rule: Rule; name: string | null; shared: boolean }
type Preview = { view: View; shared: boolean; returnPage: Page; returnStage: Stage }
type Modal = 'demo' | 'save' | 'share' | 'import' | null
const base: Active = { rule: allItems, name: null, shared: false }
const day = dates[0]
const currentHash = () => readHash(window.location.hash)
function initialProfile(): Profile {
  const stored = readStored<unknown>('profile', null, true)
  return stored === 'ana' || stored === 'bruno' || stored === 'lia'
    ? stored
    : window.location.hash
      ? 'bruno'
      : 'ana'
}
function removeFragment() {
  if (location.hash) window.history.replaceState(null, '', location.href.split('#')[0])
}
export default function App() {
  const [profile, setProfile] = useState<Profile>(initialProfile)
  const [active, setActive] = useState<Active>(base)
  const [preview, setPreview] = useState<Preview | null>(() => {
    const hash = currentHash()
    return hash && hash !== 'invalid'
      ? { view: hash, shared: true, returnPage: 'carteira', returnStage: 'query' }
      : null
  })
  const [reportRule, setReportRule] = useState<Rule>(allItems)
  const [broken, setBroken] = useState(() => currentHash() === 'invalid')
  const [previous, setPrevious] = useState<Active | null>(null)
  const [page, setPage] = useState<Page>('carteira')
  const [stage, setStage] = useState<Stage>(() => (currentHash() ? 'preview' : 'catalog'))
  const [generated, setGenerated] = useState(false)
  const [modal, setModal] = useState<Modal>(null)
  const [modalView, setModalView] = useState<View | null>(null)
  const [showAI, setShowAI] = useState(false)
  const [saved, setSaved] = useState(savedViews)
  const [audit, setAudit] = useState(history)
  const auditRef = useRef(audit)
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [saveNotice, setSaveNotice] = useState('')
  const [copied, setCopied] = useState(false)
  const [shareUrl, setShareUrl] = useState('')
  const [importText, setImportText] = useState('')
  const linkInput = useRef<HTMLInputElement>(null)
  const canRead = profile !== 'lia'
  const canEdit = profile === 'ana'
  const user = profiles[profile]
  const visibleRule = stage === 'preview' && preview ? preview.view.rule : active.rule
  const rows = selectItems(visibleRule, profile, day)
  const chips = labels(visibleRule)
  function record(actor: Profile, action: string, detail: string) {
    const result = appendAudit(auditRef.current, {
      id: newId(), actor, when: new Date().toISOString(), action, detail,
    })
    auditRef.current = result.entries
    setAudit(result.entries)
    if (!result.persisted) setMessage('Histórico disponível somente nesta sessão.')
  }
  useEffect(() => {
    function onHash() {
      const hash = currentHash()
      setBroken(hash === 'invalid')
      setPreview(hash && hash !== 'invalid'
        ? { view: hash, shared: true, returnPage: 'carteira', returnStage: 'query' }
        : null)
      setPage('carteira')
      setStage(hash ? 'preview' : 'catalog')
      setModal(null)
      setShowAI(false)
      setMessage('')
    }
    function onStorage() {
      setSaved(savedViews())
      const entries = mergeAuditRecords(auditRef.current)
      auditRef.current = entries
      setAudit(entries)
    }
    window.addEventListener('hashchange', onHash)
    window.addEventListener('storage', onStorage)
    return () => {
      window.removeEventListener('hashchange', onHash)
      window.removeEventListener('storage', onStorage)
    }
  }, [])
  useEffect(() => {
    if (preview?.shared && canRead)
      record(profile, 'Abriu filtro compartilhado', preview.view.name)
  }, [preview, profile, canRead])
  function go(next: Page) {
    setPage(next)
    setShowAI(false)
    setMessage('')
  }
  function openStage(next: Stage) {
    setStage(next)
    setShowAI(false)
    setMessage('')
  }
  function clear() {
    if (!preview || !canEdit) return
    setPreview({ ...preview, shared: false, view: { name: ruleName(allItems), rule: allItems } })
    setMessage('Filtros removidos da prévia.')
  }
  function undo() {
    if (!previous) return
    if (previous.shared && previous.name) {
      window.history.replaceState(
        null,
        '',
        location.href.split('#')[0] + shareHash({ name: previous.name, rule: previous.rule }),
      )
    } else removeFragment()
    setGenerated(true)
    setActive(previous)
    setPrevious(null)
    setMessage('Filtro anterior restaurado.')
    record(
      profile,
      'Desfez alteração de filtro',
      previous.name || labels(previous.rule).join(' · ') || 'Carteira completa',
    )
  }
  function apply(rule: Rule, name: string | null = null, shared = false) {
    if (!canEdit) return
    setPrevious(active)
    setActive({ rule, name, shared })
    setPreview(null)
    removeFragment()
    setGenerated(true)
    openStage('query')
    setMessage('Filtro aplicado. ' + ruleName(rule) + '.')
    record(profile, 'Aplicou critérios revisados', labels(rule).join(' · ') || 'Carteira completa')
  }
  function save() {
    if (!canEdit || !modalView) return
    const title = name.trim()
    if (!title || title.length > 80) {
      setError('Digite um nome de até 80 caracteres.')
      return
    }
    const existing = savedViews()
    if (
      existing.some((view) => view.name.toLocaleLowerCase('pt-BR') === title.toLocaleLowerCase('pt-BR'))
    ) {
      setError('Já existe um filtro com esse nome. Escolha outro.')
      return
    }
    const entry: Saved = {
      id: newId(),
      name: title,
      rule: { ...modalView.rule },
      created: new Date().toISOString(),
    }
    const updated = [entry, ...existing]
    if (!writeStored('views', updated)) {
      setError(
        'O navegador não conseguiu salvar o filtro. Libere o armazenamento local e tente novamente.',
      )
      return
    }
    setSaved(updated)
    setModal(null)
    setMessage('Filtro salvo em Meus comandos e Filtros salvos.')
    setSaveNotice('Filtro “' + title + '” salvo em Meus comandos e Filtros salvos.')
    record(profile, 'Salvou filtro', title + ' · ' + labels(entry.rule).join(' · '))
  }
  function openSaved(view: View) {
    openPreview(view, false)
    record(profile, 'Abriu filtro salvo', view.name)
  }
  function openPreview(view: View, shared: boolean) {
    setPreview({ view, shared, returnPage: page, returnStage: stage })
    openStage('preview')
    setPage('carteira')
  }
  function dismissPreview() {
    const destination = preview
    setPreview(null)
    removeFragment()
    setPage(destination?.returnPage ?? 'carteira')
    openStage(destination?.returnStage ?? 'query')
  }
  function printCurrent() {
    setReportRule(active.rule)
    openStage('report')
  }
  function readPreview() {
    if (!preview || !canRead) return
    setReportRule(preview.view.rule)
    openStage('report')
    record(profile, 'Consultou relatório por filtro', preview.view.name)
  }
  function closeReport() {
    openStage(preview ? 'preview' : 'properties')
  }
  function receiveFilter() {
    if (!canRead) return
    setImportText('')
    openModal('import')
  }
  function importFilter() {
    if (!canRead) return
    const view = resolveFilterLink(importText)
    if (!view) {
      setError('Use um link gerado nesta demonstração. O código curto precisa estar registrado neste navegador.')
      return
    }
    setModal(null)
    openPreview(view, true)
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(shareUrl)
      setCopied(true)
      record(profile, 'Copiou link do filtro', modalView?.name || '')
    } catch {
      linkInput.current?.focus()
      linkInput.current?.select()
      setError('Link selecionado. Use o comando Copiar do navegador.')
    }
  }
  function changeProfile(next: Profile) {
    if (next === profile) return
    writeStored('profile', next, true)
    setProfile(next)
    setShowAI(false)
    setPrevious(null)
    setMessage('')
    setPage('carteira')
    if (preview?.shared) {
      setActive(base)
      setGenerated(false)
      openStage('preview')
    } else if (active.shared && active.name) {
      setPreview({
        view: { name: active.name, rule: active.rule }, shared: true,
        returnPage: 'carteira', returnStage: 'properties',
      })
      setActive(base)
      setGenerated(false)
      openStage('preview')
    } else {
      setPreview(null)
      openStage('query')
      setGenerated(false)
      setActive(base)
    }
  }
  function openModal(next: Modal) {
    setError('')
    setCopied(false)
    setModal(next)
  }
  function saveFilter(view: View) {
    if (!canEdit) return
    setSaveNotice('')
    setModalView(view)
    setName(view.name)
    openModal('save')
  }
  function generateLink(view: View) {
    if (!canRead) return
    const link = createFilterLink(view)
    setModalView(view)
    setShareUrl(link || '')
    openModal('share')
    if (!link) {
      setError('O navegador não conseguiu guardar o link. Libere o armazenamento local e tente novamente.')
      return
    }
    record(profile, 'Gerou link do filtro', view.name + ' · ' + labels(view.rule).join(' · '))
  }
  const availableAudit = audit.filter((e) => canEdit || e.actor === profile)
  const report = page === 'carteira'
  return (
    <div className="case-shell">
      <main className={canRead && report && !broken ? 'case-main desktop-main' : 'case-main'}>
        {!canRead ? (
          <section className="surface access">
            <LockKeyhole />
            <h2>Acesso restrito ao relatório</h2>
            <p>Este perfil precisa de permissão para consultar a Carteira de Pedidos.</p>
            <button className="btn-secondary" onClick={() => openModal('demo')}>
              Ver perfis da demonstração
            </button>
          </section>
        ) : report ? (
          broken ? (
            <section className="surface">
              <Empty title="Link de filtro inválido">
                <p>O endereço está incompleto ou usa uma versão desconhecida.</p>
                <button
                  className="btn-secondary"
                  onClick={() => {
                    setBroken(false)
                    openStage('query')
                    removeFragment()
                    setActive(base)
                  }}
                >
                  Abrir carteira completa
                </button>
              </Empty>
            </section>
          ) : (
            <div className="workspace-stack">
              <ReportDesktop active={stage === 'catalog'} onProperties={() => openStage('properties')} />
              {(stage === 'properties' || (stage === 'report' && !preview)) && (
                <ReportProperties
                  onEditQuery={() => openStage('query')}
                  onPrint={printCurrent}
                  onReceiveLink={receiveFilter}
                  status={message}
                  onUndo={previous ? undo : undefined}
                  onDismiss={() => openStage('catalog')}
                />
              )}
              {(stage === 'query' || stage === 'preview') && (
                <div className="generator-float">
                  <QueryGenerator
                    onClose={() => openStage('properties')}
                    key={profile}
                    canEdit={canEdit}
                    generated={generated}
                    rule={active.rule}
                    onGenerate={() => {
                      setGenerated(true)
                      setMessage('SQL gerado.')
                    }}
                    onAI={() => {
                      setShowAI(true)
                      setMessage('')
                      setSaveNotice('')
                    }}
                  />
                </div>
              )}
              {stage === 'report' && (
                <Dialog wide title="Teste de Impressão" onClose={closeReport}>
                  <GeneratedReport rows={selectItems(reportRule, profile, day)} day={day} criteria={labels(reportRule)} />
                  <footer className="preview-tools">
                    <button className="quiet" onClick={closeReport}>
                      {preview ? 'Voltar à prévia' : 'Voltar às propriedades'}
                    </button>
                  </footer>
                </Dialog>
              )}
              {stage === 'preview' && preview && (
                <Dialog wide title="Prévia do filtro · Simulação" onClose={dismissPreview}>
                  <section className="surface result-pane" aria-label="Prévia dos pedidos">
                    <header className="result-head">
                      <div className="flex items-center gap-2">
                        <span className="section-icon">
                          <ListFilter size={17} />
                        </span>
                        <h2>{preview.view.name}</h2>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {canEdit && chips.length > 0 && (
                          <button
                            className="btn-secondary small"
                            onClick={() => saveFilter(preview.view)}
                          >
                            <Bookmark size={15} />
                            Salvar filtro
                          </button>
                        )}
                          <button className="btn-secondary small" onClick={() => generateLink(preview.view)}>
                            <Link2 size={15} />
                            Gerar link do filtro
                          </button>
                      </div>
                    </header>
                    <div className="scope">
                      <span>
                        <Building2 size={14} />
                        {user.access}
                      </span>
                      <span>
                        <CalendarDays size={14} />
                        {dateLabel(day, true)}
                      </span>
                      {preview.shared && (
                        <span>
                          <Link2 size={14} />
                          Filtro compartilhado
                        </span>
                      )}
                    </div>
                    {chips.length > 0 && (
                      <div className="filter-row">
                        <Filter size={14} />
                        {chips.map((chip) => (
                          <span className="chip" key={chip}>
                            {chip}
                          </span>
                        ))}
                        {canEdit && (
                          <button className="text-btn" onClick={clear}>
                            <X size={13} />
                            Limpar
                          </button>
                        )}
                      </div>
                    )}
                    {rows.length ? (
                      <Orders rows={rows} day={day} />
                    ) : (
                      <Empty title="Nenhum item encontrado">
                        <p>Os critérios atuais não retornaram itens nas unidades deste perfil.</p>
                        {canEdit && chips.length > 0 && (
                          <button className="btn-secondary" onClick={clear}>
                            Limpar filtros
                          </button>
                        )}
                      </Empty>
                    )}
                    <footer className="result-foot">
                      <span>
                        {rows.length} {rows.length === 1 ? 'item' : 'itens'}
                      </span>
                      <span>
                        <ShieldCheck size={14} /> Consulta de leitura
                      </span>
                    </footer>
                  </section>
                  <footer className="preview-tools">
                    <button className="quiet" onClick={dismissPreview}>
                      {preview.returnPage === 'salvos' ? 'Voltar aos filtros salvos' : 'Cancelar'}
                    </button>
                    <button className="quiet" onClick={() => openModal('demo')}>
                      Perfil
                    </button>
                    {canEdit ? (
                      <button className="btn-primary" onClick={() => apply(preview.view.rule, preview.view.name, preview.shared)}>
                        Aplicar à consulta
                      </button>
                    ) : (
                      <button className="btn-primary" onClick={readPreview}>Ver relatório</button>
                    )}
                  </footer>
                  {message && (
                    <p className="hint" role="status">
                      {message}
                    </p>
                  )}
                </Dialog>
              )}
              {stage === 'query' && (message || previous) && (
                <div className="feedback" role="status">
                  {message}
                  {previous && (
                    <button className="text-btn" onClick={undo}>
                      <RotateCcw size={14} />
                      Desfazer
                    </button>
                  )}
                </div>
              )}
            </div>
          )
        ) : page === 'salvos' ? (
          <section className="surface">
            <header className="utility-head">
              <h1>Filtros salvos</h1>
              <button className="btn-secondary" onClick={receiveFilter}>
                <Link2 size={15} /> Usar link de filtro
              </button>
              <button className="quiet" onClick={() => go('carteira')}>
                Voltar ao relatório
              </button>
            </header>
            {canEdit && saved.length ? (
              <ul className="saved-list">
                {saved.map((s) => (
                  <li key={s.id}>
                    <div className="list-icon">
                      <Bookmark size={18} />
                    </div>
                    <div>
                      <strong>{s.name}</strong>
                      <small>{labels(s.rule).join(' · ') || 'Todos os itens'}</small>
                    </div>
                    <button className="btn-secondary small ml-auto" onClick={() => openSaved(s)}>
                      Abrir
                      <ArrowRight size={14} />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty title={canEdit ? 'Você ainda não salvou filtros' : 'Receba filtros por link'}>
                <p>
                  {canEdit
                    ? 'Use “Salvar filtro” no chat ou na prévia para guardar os critérios.'
                    : 'Use o link recebido para consultar os itens permitidos ao seu perfil.'}
                </p>
                <button className="btn-secondary" onClick={() => go('carteira')}>
                  Voltar ao relatório
                </button>
              </Empty>
            )}
          </section>
        ) : (
          <section className="surface">
            <header className="utility-head">
              <h1>Histórico</h1>
              <button className="quiet" onClick={() => go('carteira')}>
                Voltar ao relatório
              </button>
            </header>
            {availableAudit.length ? (
              <ul className="audit-list">
                {availableAudit.map((entry) => (
                  <li key={entry.id}>
                    <Activity size={16} />
                    <div>
                      <strong>{entry.action}</strong>
                      <small>{entry.detail}</small>
                    </div>
                    <div className="audit-meta">
                      {profiles[entry.actor].name}
                      <small>
                        {new Date(entry.when).toLocaleString('pt-BR', {
                          dateStyle: 'short',
                          timeStyle: 'short',
                        })}
                      </small>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty title="Nenhuma ação registrada">
                <p>As ações de aplicar, salvar e compartilhar filtros aparecem aqui.</p>
              </Empty>
            )}
          </section>
        )}
        <footer className="prototype-tools">
          <span>Simulação local · {user.role}</span>
          <button onClick={() => openModal('demo')}>Configurar demonstração</button>
          {canRead && (
            <details>
              <summary>Recursos da demonstração</summary>
              <div>
                <button onClick={() => go('carteira')}>Relatório</button>
                <button onClick={() => go('salvos')}>Filtros salvos</button>
                <button onClick={() => go('historico')}>Histórico</button>
              </div>
            </details>
          )}
        </footer>
      </main>
      {showAI && canEdit && (
        <Dialog title="Adaptar com IA" className="query-assist-window" onClose={() => setShowAI(false)}>
          <FilterPanel
            current={active.rule}
            profile={profile}
            day={day}
            saved={saved}
            saveNotice={saveNotice}
            onApply={apply}
            onSave={saveFilter}
            onShare={generateLink}
            onImport={(view) => record(profile, 'Carregou filtro por link', view.name)}
          />
        </Dialog>
      )}
      {modal === 'demo' && (
        <Dialog title="Configurar demonstração" onClose={() => setModal(null)}>
          <p className="hint mt-2">Experimente o mesmo relatório com diferentes perfis de acesso.</p>
          <label className="form-label">
            Perfil simulado
            <select value={profile} onChange={(e) => changeProfile(e.target.value as Profile)}>
              {Object.entries(profiles).map(([key, p]) => (
                <option key={key} value={key}>
                  {p.name} · {p.role}
                </option>
              ))}
            </select>
          </label>
          <p className="hint flex items-center gap-2">
            <MapPin size={14} />
            {user.access}
          </p>
          <button className="btn-primary mt-5" onClick={() => setModal(null)}>
            Concluir
          </button>
        </Dialog>
      )}
      {modal === 'import' && canRead && (
        <Dialog title="Usar link de filtro" className="query-assist-window filter-utility-window" onClose={() => setModal(null)}>
          <p className="hint">Cole um link gerado nesta demonstração. Você poderá conferir os itens antes de continuar.</p>
          <form onSubmit={(event) => {
            event.preventDefault()
            importFilter()
          }}>
            <label className="form-label">
              Link de filtro recebido
              <input autoFocus value={importText} maxLength={3400}
                onChange={(event) => {
                  setImportText(event.target.value)
                  setError('')
                }} placeholder="Cole o link recebido" />
            </label>
            {error && <p role="alert" className="error">{error}</p>}
            <button className="btn-primary mt-4" disabled={!importText.trim()}>
              Ver prévia
            </button>
          </form>
        </Dialog>
      )}
      {modal === 'save' && canEdit && (
        <Dialog title="Salvar filtro" className="query-assist-window filter-utility-window" onClose={() => setModal(null)}>
          <p className="hint mt-2">Dê um nome para reutilizar estes critérios em Meus comandos e Filtros salvos.</p>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              save()
            }}
          >
            <label className="form-label">
              Nome do filtro
              <input
                required
                autoFocus
                maxLength={80}
                value={name}
                onChange={(e) => {
                  setName(e.target.value)
                  setError('')
                }}
              />
            </label>
            {error && (
              <p role="alert" className="error">
                {error}
              </p>
            )}
            <button className="btn-primary mt-4">
              <Bookmark size={16} />
              Salvar
            </button>
          </form>
        </Dialog>
      )}
      {modal === 'share' && canRead && modalView && (
        <Dialog title="Link do filtro" className="query-assist-window filter-utility-window" onClose={() => setModal(null)}>
          <p className="share-name">{modalView.name}</p>
          <p className="hint">Link curto ilustrativo. Cole em Usar link de filtro neste navegador para carregar os critérios.</p>
          <label className="form-label">
            Link do filtro
            <input ref={linkInput} value={shareUrl} readOnly onFocus={(e) => e.target.select()} />
          </label>
          {error && (
            <p role="status" className="notice">
              {error}
            </p>
          )}
          <button className="btn-primary mt-4" disabled={!shareUrl} onClick={copy}>
            {copied ? <Check size={16} /> : <Copy size={16} />}
            <span aria-live="polite">{copied ? 'Link copiado' : 'Copiar link'}</span>
          </button>
        </Dialog>
      )}
    </div>
  )
}
