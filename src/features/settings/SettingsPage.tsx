import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { TopBar } from '../../components/TopBar'
import { moveCategory } from '../../db/categories'
import { db } from '../../db/db'
import { clearSuggestions, deleteSuggestion } from '../../db/suggestions'
import type { Category } from '../../db/types'
import { BackupSection } from './BackupSection'
import { CategoryDialog } from './CategoryDialog'

const SUGGESTIONS_PREVIEW = 15
const BUILD_DATE_FORMAT: Intl.DateTimeFormatOptions = { dateStyle: 'short', timeStyle: 'short' }

export function SettingsPage() {
  const navigate = useNavigate()
  // undefined = fechado; null = nova; Category = editando
  const [editing, setEditing] = useState<Category | null>()
  const [showAllSuggestions, setShowAllSuggestions] = useState(false)

  const categories = useLiveQuery(() => db.categories.orderBy('order').toArray())
  const suggestions = useLiveQuery(async () => {
    const all = await db.suggestions.toArray()
    return all.sort((a, b) => b.count - a.count || a.key.localeCompare(b.key))
  })

  if (!categories || !suggestions) return null

  const visibleSuggestions = showAllSuggestions ? suggestions : suggestions.slice(0, SUGGESTIONS_PREVIEW)

  return (
    <div className="page">
      <TopBar title="Configurações" onBack={() => navigate('/listas')} />

      <main className="content">
        <BackupSection />

        <section className="section">
          <h2 className="section__title">Categorias</h2>
          <p className="section__hint">Use as setas para seguir a ordem dos corredores do seu mercado.</p>
          <ul className="rows">
            {categories.map((c, i) => (
              <li key={c.id} className="row row--static">
                <span className="dot dot--lg" style={{ background: c.color }} />
                <button className="row__main row__link" onClick={() => setEditing(c)}>
                  <span className="row__name">{c.name}</span>
                  {c.locked && <span className="row__note">fixa — recebe itens sem categoria</span>}
                </button>
                <button
                  className="icon-btn icon-btn--sm"
                  onClick={() => moveCategory(c.id, -1)}
                  disabled={i === 0}
                  aria-label={`Mover ${c.name} para cima`}
                >
                  ↑
                </button>
                <button
                  className="icon-btn icon-btn--sm"
                  onClick={() => moveCategory(c.id, 1)}
                  disabled={i === categories.length - 1}
                  aria-label={`Mover ${c.name} para baixo`}
                >
                  ↓
                </button>
              </li>
            ))}
          </ul>
          <button className="btn btn--block section__action" onClick={() => setEditing(null)}>
            + Nova categoria
          </button>
        </section>

        <section className="section">
          <h2 className="section__title">Sugestões ({suggestions.length})</h2>
          <p className="section__hint">
            Itens que você já usou, mais frequentes primeiro. Remova os que não quer mais ver.
          </p>
          {suggestions.length === 0 ? (
            <p className="section__hint">Nenhuma ainda — elas aparecem conforme você adiciona itens.</p>
          ) : (
            <>
              <ul className="rows">
                {visibleSuggestions.map((s) => (
                  <li key={s.id} className="row row--static">
                    <span className="row__main">
                      <span className="row__name">{s.name}</span>
                      <span className="row__note">
                        {categories.find((c) => c.id === s.categoryId)?.name ?? 'Sem categoria'} · usado {s.count}×
                      </span>
                    </span>
                    <button
                      className="icon-btn icon-btn--sm"
                      onClick={() => deleteSuggestion(s.id)}
                      aria-label={`Remover sugestão ${s.name}`}
                    >
                      ×
                    </button>
                  </li>
                ))}
              </ul>
              {suggestions.length > SUGGESTIONS_PREVIEW && (
                <button className="btn btn--block section__action" onClick={() => setShowAllSuggestions((v) => !v)}>
                  {showAllSuggestions ? 'Mostrar menos' : `Mostrar todas (${suggestions.length})`}
                </button>
              )}
              <button
                className="btn btn--block btn--danger section__action"
                onClick={() => {
                  if (confirm('Apagar todo o histórico de sugestões?')) void clearSuggestions()
                }}
              >
                Limpar sugestões
              </button>
            </>
          )}
        </section>

        <section className="section">
          <h2 className="section__title">Sobre</h2>
          <p className="section__hint">
            Compras — versão de {new Date(__BUILD_DATE__).toLocaleString('pt-BR', BUILD_DATE_FORMAT)}.
            <br />O app se atualiza sozinho quando há uma versão nova e você está com internet.
          </p>
        </section>
      </main>

      <CategoryDialog
        open={editing !== undefined}
        category={editing ?? undefined}
        onClose={() => setEditing(undefined)}
      />
    </div>
  )
}
