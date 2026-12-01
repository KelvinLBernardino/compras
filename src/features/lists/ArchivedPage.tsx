import { useLiveQuery } from 'dexie-react-hooks'
import { Link, useNavigate } from 'react-router-dom'
import { TopBar } from '../../components/TopBar'
import { db } from '../../db/db'
import { formatDate } from '../../lib/format'

export function ArchivedPage() {
  const navigate = useNavigate()

  const lists = useLiveQuery(async () => {
    const archived = await db.lists.where('status').equals('archived').toArray()
    archived.sort((a, b) => (b.archivedAt ?? 0) - (a.archivedAt ?? 0))
    return Promise.all(
      archived.map(async (list) => {
        const items = await db.items.where('listId').equals(list.id).toArray()
        return { ...list, total: items.length, bought: items.filter((i) => i.checked).length }
      }),
    )
  })

  return (
    <div className="page">
      <TopBar title="Compras anteriores" onBack={() => navigate('/listas')} />
      <main className="content">
        {lists?.length === 0 && (
          <div className="empty">
            <p>Nenhuma compra finalizada ainda.</p>
            <p>Ao finalizar uma compra, a lista fica guardada aqui.</p>
          </div>
        )}
        <ul className="cards">
          {lists?.map((list) => (
            <li key={list.id}>
              <Link to={`/lista/${list.id}`} className="card">
                <span className="card__title">{list.name}</span>
                <span className="card__meta">
                  {formatDate(list.archivedAt ?? list.updatedAt)} · {list.bought} de {list.total} comprados
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </main>
    </div>
  )
}
