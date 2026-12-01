import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Modal } from '../../components/Modal'
import { NameDialog } from '../../components/NameDialog'
import { TopBar } from '../../components/TopBar'
import { db } from '../../db/db'
import { deleteList, renameList } from '../../db/lists'
import { pluralize } from '../../lib/format'
import { AddItemBar } from './AddItemBar'
import { groupByCategory } from './grouping'
import { ItemDialog } from './ItemDialog'

export function ListPage() {
  const listId = Number(useParams().id)
  const navigate = useNavigate()
  const [editingId, setEditingId] = useState<number>()
  const [menuOpen, setMenuOpen] = useState(false)
  const [renaming, setRenaming] = useState(false)

  // null = não encontrada; undefined = carregando
  const list = useLiveQuery(async () => (await db.lists.get(listId)) ?? null, [listId])
  const items = useLiveQuery(() => db.items.where('listId').equals(listId).toArray(), [listId])
  const categories = useLiveQuery(() => db.categories.orderBy('order').toArray())

  useEffect(() => {
    if (list === null) navigate('/listas', { replace: true })
  }, [list, navigate])

  const groups = useMemo(() => groupByCategory(items ?? [], categories ?? []), [items, categories])
  const editingItem = items?.find((i) => i.id === editingId)

  if (!list || !items || !categories) return null

  async function handleDelete() {
    if (!confirm(`Excluir a lista “${list!.name}” e todos os seus itens?`)) return
    setMenuOpen(false)
    await deleteList(listId)
    navigate('/listas', { replace: true })
  }

  return (
    <div className="page">
      <TopBar
        title={list.name}
        onBack={() => navigate('/listas')}
        actions={
          <button className="icon-btn" onClick={() => setMenuOpen(true)} aria-label="Opções da lista">
            ⋮
          </button>
        }
      >
        <AddItemBar listId={listId} />
      </TopBar>

      <main className="content">
        {items.length === 0 ? (
          <div className="empty">
            <p>Lista vazia.</p>
            <p>Quando algo estiver acabando em casa, adicione aqui.</p>
          </div>
        ) : (
          <>
            <p className="summary">{pluralize(items.length, 'item', 'itens')}</p>
            {groups.map(({ category, items }) => (
              <section key={category.id} className="group">
                <h2 className="group__title">
                  <span className="dot" style={{ background: category.color }} />
                  {category.name}
                </h2>
                <ul className="rows">
                  {items.map((item) => (
                    <li key={item.id}>
                      <button
                        className={`row${item.checked ? ' row--checked' : ''}`}
                        onClick={() => setEditingId(item.id)}
                      >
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
            ))}
          </>
        )}
      </main>

      {items.length > 0 && (
        <footer className="bottombar">
          <button className="btn btn--primary btn--block" onClick={() => navigate(`/lista/${listId}/compras`)}>
            Ir às compras
          </button>
        </footer>
      )}

      <ItemDialog item={editingItem} categories={categories} onClose={() => setEditingId(undefined)} />

      <Modal open={menuOpen} title={list.name} onClose={() => setMenuOpen(false)}>
        <div className="menu">
          <button
            className="btn"
            onClick={() => {
              setMenuOpen(false)
              setRenaming(true)
            }}
          >
            Renomear lista
          </button>
          <button className="btn" onClick={() => navigate('/listas')}>
            Todas as listas
          </button>
          <button className="btn btn--danger" onClick={handleDelete}>
            Excluir lista
          </button>
        </div>
      </Modal>

      <NameDialog
        open={renaming}
        title="Renomear lista"
        initialValue={list.name}
        confirmLabel="Salvar"
        onConfirm={async (name) => {
          await renameList(listId, name)
          setRenaming(false)
        }}
        onClose={() => setRenaming(false)}
      />
    </div>
  )
}
