import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { TopBar } from '../../components/TopBar'
import { db } from '../../db/db'
import { finishShopping, toggleItem } from '../../db/shopping'
import { useWakeLock } from '../../lib/useWakeLock'
import { AddItemBar } from '../items/AddItemBar'
import { groupByCategory } from '../items/grouping'
import { FinishDialog } from './FinishDialog'

export function ShoppingPage() {
  const listId = Number(useParams().id)
  const navigate = useNavigate()
  const [adding, setAdding] = useState(false)
  const [finishing, setFinishing] = useState(false)
  useWakeLock()

  const list = useLiveQuery(async () => (await db.lists.get(listId)) ?? null, [listId])
  const items = useLiveQuery(() => db.items.where('listId').equals(listId).toArray(), [listId])
  const categories = useLiveQuery(() => db.categories.orderBy('order').toArray())

  // Enquanto finaliza, quem navega é handleFinish (para a lista nova, se houver).
  const finishedRef = useRef(false)
  useEffect(() => {
    if (finishedRef.current) return
    if (list === null || list?.status === 'archived') navigate('/listas', { replace: true })
  }, [list, navigate])

  const groups = useMemo(
    () => groupByCategory(items ?? [], categories ?? [], { checkedLast: true }),
    [items, categories],
  )

  if (!list || !items || !categories) return null

  const total = items.length
  const done = items.filter((i) => i.checked).length
  const allDone = total > 0 && done === total

  async function handleToggle(id: number) {
    navigator.vibrate?.(10)
    await toggleItem(id)
  }

  async function handleFinish(carryOver: boolean) {
    finishedRef.current = true
    const { newListId } = await finishShopping(listId, carryOver)
    setFinishing(false)
    navigate(newListId !== undefined ? `/lista/${newListId}` : '/listas', { replace: true })
  }

  return (
    <div className="page">
      <TopBar
        title={list.name}
        onBack={() => navigate(`/lista/${listId}`)}
        actions={
          <button
            className="icon-btn"
            onClick={() => setAdding((v) => !v)}
            aria-label={adding ? 'Fechar adicionar item' : 'Adicionar item'}
            aria-expanded={adding}
          >
            {adding ? '×' : '+'}
          </button>
        }
      >
        {adding && <AddItemBar listId={listId} />}
        <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done}>
          <div className="progress__bar" style={{ width: total ? `${(done / total) * 100}%` : 0 }} />
        </div>
        <p className="progress__label">
          {done} de {total} no carrinho
        </p>
      </TopBar>

      <main className="content">
        {total === 0 && (
          <div className="empty">
            <p>Lista vazia.</p>
          </div>
        )}
        {allDone && <p className="all-done">Tudo no carrinho!</p>}

        {groups.map(({ category, items }) => {
          const groupDone = items.filter((i) => i.checked).length
          return (
            <section key={category.id} className="group">
              <h2 className="group__title">
                <span className="dot" style={{ background: category.color }} />
                {category.name}
                <span className="group__count">
                  {groupDone}/{items.length}
                </span>
              </h2>
              <ul className="rows">
                {items.map((item) => (
                  <li key={item.id}>
                    <button
                      className={`row row--check${item.checked ? ' row--checked' : ''}`}
                      role="checkbox"
                      aria-checked={item.checked}
                      onClick={() => handleToggle(item.id)}
                    >
                      <span className="checkbox" aria-hidden="true">
                        {item.checked && '✓'}
                      </span>
                      <span className="row__main">
                        <span className="row__name">{item.name}</span>
                        {item.note && <span className="row__note">{item.note}</span>}
                      </span>
                      {item.quantity && <span className="row__qty">{item.quantity}</span>}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )
        })}
      </main>

      <footer className="bottombar">
        <button
          className={`btn btn--block ${allDone ? 'btn--primary' : ''}`}
          onClick={() => setFinishing(true)}
          disabled={total === 0}
        >
          Finalizar compra
        </button>
      </footer>

      <FinishDialog open={finishing} items={items} onConfirm={handleFinish} onClose={() => setFinishing(false)} />
    </div>
  )
}
