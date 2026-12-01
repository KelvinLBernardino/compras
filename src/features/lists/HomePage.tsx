import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { NameDialog } from '../../components/NameDialog'
import { TopBar } from '../../components/TopBar'
import { getLastBackupAt } from '../../db/backup'
import { db } from '../../db/db'
import { createList, defaultListName } from '../../db/lists'
import { backupReminder } from '../../lib/backupReminder'
import { formatRelativeDay, pluralize } from '../../lib/format'

export function HomePage() {
  const navigate = useNavigate()
  const [creating, setCreating] = useState(false)

  const lists = useLiveQuery(async () => {
    const active = await db.lists.where('status').equals('active').toArray()
    active.sort((a, b) => b.updatedAt - a.updatedAt)
    return Promise.all(
      active.map(async (list) => {
        const total = await db.items.where('listId').equals(list.id).count()
        return { ...list, total }
      }),
    )
  })

  const archivedCount = useLiveQuery(() => db.lists.where('status').equals('archived').count())

  const reminder = useLiveQuery(async () => backupReminder(await getLastBackupAt(), (await db.items.count()) > 0))

  async function handleCreate(name: string) {
    const id = await createList(name)
    setCreating(false)
    navigate(`/lista/${id}`)
  }

  return (
    <div className="page">
      <TopBar
        title="Minhas listas"
        actions={
          <Link to="/config" className="icon-btn" aria-label="Configurações">
            ⚙
          </Link>
        }
      />

      <main className="content">
        {reminder && (
          <Link to="/config" className="notice notice--warn">
            {reminder} <strong>Fazer backup →</strong>
          </Link>
        )}

        {lists?.length === 0 && (
          <div className="empty">
            <p>Nenhuma lista ainda.</p>
            <p>Crie uma e vá adicionando itens conforme eles acabarem em casa.</p>
          </div>
        )}

        <ul className="cards">
          {lists?.map((list) => (
            <li key={list.id}>
              <Link to={`/lista/${list.id}`} className="card">
                <span className="card__title">{list.name}</span>
                <span className="card__meta">
                  {pluralize(list.total, 'item', 'itens')} · alterada {formatRelativeDay(list.updatedAt)}
                </span>
              </Link>
            </li>
          ))}
        </ul>

        {!!archivedCount && (
          <Link to="/arquivadas" className="link-row">
            Compras anteriores ({archivedCount}) →
          </Link>
        )}
      </main>

      <button className="fab" onClick={() => setCreating(true)}>
        + Nova lista
      </button>

      <NameDialog
        open={creating}
        title="Nova lista"
        initialValue={defaultListName()}
        confirmLabel="Criar"
        onConfirm={handleCreate}
        onClose={() => setCreating(false)}
      />
    </div>
  )
}
