import { db } from './db'
import { defaultListName } from './lists'

/** Marca/desmarca um item durante a compra. */
export async function toggleItem(id: number): Promise<void> {
  await db.transaction('rw', db.items, db.lists, async () => {
    const item = await db.items.get(id)
    if (!item) return
    await db.items.update(id, { checked: !item.checked })
    await db.lists.update(item.listId, { updatedAt: Date.now() })
  })
}

export interface FinishResult {
  /** Lista nova criada com os itens não comprados (se houver). */
  newListId?: number
}

/**
 * Finaliza a compra: arquiva a lista. Se `carryOver`, os itens não marcados
 * são copiados para uma nova lista ativa (a arquivada fica intacta como histórico).
 */
export async function finishShopping(listId: number, carryOver: boolean): Promise<FinishResult> {
  return db.transaction('rw', db.lists, db.items, async () => {
    const list = await db.lists.get(listId)
    if (!list || list.status === 'archived') return {}

    const now = Date.now()
    await db.lists.update(listId, { status: 'archived', archivedAt: now, updatedAt: now })

    if (!carryOver) return {}
    const pending = await db.items
      .where('listId')
      .equals(listId)
      .filter((i) => !i.checked)
      .toArray()
    if (pending.length === 0) return {}

    const newListId = await db.lists.add({
      name: defaultListName(),
      status: 'active',
      createdAt: now,
      updatedAt: now,
    })
    await db.items.bulkAdd(
      pending.map(({ id: _id, ...item }) => ({ ...item, listId: newListId, createdAt: now })),
    )
    return { newListId }
  })
}
