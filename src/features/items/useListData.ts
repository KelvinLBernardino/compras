import { useLiveQuery } from 'dexie-react-hooks'
import { useParams } from 'react-router-dom'
import { db } from '../../db/db'

/**
 * Lê o id da rota e carrega lista, itens e categorias (reativos).
 * `list`: undefined = carregando; null = inexistente ou id inválido.
 */
export function useListData() {
  const raw = useParams().id
  const listId = Number(raw)
  const valid = Number.isInteger(listId) && listId > 0

  const list = useLiveQuery(async () => (valid ? ((await db.lists.get(listId)) ?? null) : null), [listId, valid])
  const items = useLiveQuery(
    () => (valid ? db.items.where('listId').equals(listId).toArray() : []),
    [listId, valid],
  )
  const categories = useLiveQuery(() => db.categories.orderBy('order').toArray())

  return { listId, list, items, categories }
}
