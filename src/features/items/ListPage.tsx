import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Modal } from '../../components/Modal'
import { NameDialog } from '../../components/NameDialog'
import { TopBar } from '../../components/TopBar'
import { db } from '../../db/db'
import { deleteList, renameList } from '../../db/lists'
import type { Item } from '../../db/types'
import { formatDate, pluralize } from '../../lib/format'
import { ReuseDialog } from '../lists/ReuseDialog'
import { AddItemBar } from './AddItemBar'
import { groupByCategory } from './grouping'
import { ItemDialog } from './ItemDialog'

export function ListPage() {
  const listId = Number(useParams().id)
  const navigate = useNavigate()
  const [editingId, setEditingId] = useState<number>()
  const [menuOpen, setMenuOpen] = useState(false)
  const [renaming, setRenaming] = useState(false)
  const [reusing, setReusing] = useState(false)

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

  const archived = list.status === 'archived'
  const backTo = archived ? '/arquivadas' : '/listas'
  const bought = items.filter((i) => i.checked).length

  async function handleDelete() {
    if (!confirm(`Excluir a lista “${list!.name}” e todos os seus itens?`)) return
    setMenuOpen(false)
    await deleteList(listId)
    navigate(backTo, { replace: true })
  }

  return (
    <div className="page">
      <TopBar
        title={list.name}
        onBack={() => navigate(backTo)}
        actions={
          <button className="icon-btn" onClick={() => setMenuOpen(true)} aria-label="Opções da lista">
            ⋮
          </button>
        }
      >
        {!archived && <AddItemBar listId={listId} />}
      </TopBar>

      <main className="content">
        {archived && (
          <p className="notice">
            Compra finalizada em {formatDate(list.archivedAt ?? list.updatedAt)} · {bought} de{' '}
            {pluralize(items.length, 'item comprado', 'itens comprados')}
          </p>
        )}

        {items.length === 0 ? (
          <div className="empty">
            <p>Lista vazia.</p>
            {!archived && <p>Quando algo estiver acabando em casa, adicione aqui.</p>}
          </div>
        ) : (
          <>
            {!archived && <p className="summary">{pluralize(items.length, 'item', 'itens')}</p>}
            {groups.map(({ category, items }) => (
              <section key={category.id} className="group">
                <h2 className="group__title">
                  <span className="dot" style={{ background: category.color }} />
                  {category.name}
                </h2>
                <ul className="rows">
                  {items.map((item) => (
                    <li key={item.id}>
                      {archived ? (
                        <div className="row" aria-label={`${item.name}${item.checked ? ' (comprado)' : ' (não comprado)'}`}>
                          <span className={`checkbox${item.checked ? ' checkbox--on' : ''}`} aria-hidden="true">
                            {item.checked && '✓'}
                          </span>
                          <ItemText item={item} />
                        </div>
                      ) : (
                        <button
                          className={`row${item.checked ? ' row--checked' : ''}`}
                          onClick={() => setEditingId(item.id)}
                        >
                          <ItemText item={item} />
                        </button>
                      )}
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
          {archived ? (
            <button className="btn btn--primary btn--block" onClick={() => setReusing(true)}>
              Reutilizar lista
            </button>
          ) : (
            <button className="btn btn--primary btn--block" onClick={() => navigate(`/lista/${listId}/compras`)}>
              Ir às compras
            </button>
          )}
        </footer>
      )}

      {!archived && (
        <ItemDialog item={editingItem} categories={categories} onClose={() => setEditingId(undefined)} />
      )}

      <ReuseDialog
        open={reusing}
        sourceListId={listId}
        onDone={(targetId) => {
          setReusing(false)
          navigate(`/lista/${targetId}`)
        }}
        onClose={() => setReusing(false)}
      />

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

function ItemText({ item }: { item: Item }) {
  return (
    <>
      <span className="row__main">
        <span className="row__name">{item.name}</span>
        {item.note && <span className="row__note">{item.note}</span>}
      </span>
      {item.quantity && <span className="row__qty">{item.quantity}</span>}
    </>
  )
}
