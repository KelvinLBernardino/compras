import { db } from './db'
import { addItem } from './items'
import { createList, defaultListName } from './lists'

export interface ReuseResult {
  listId: number
  /** Itens incluídos (os que já estavam na lista de destino não contam). */
  added: number
}

/**
 * Reutiliza os itens de uma lista (normalmente arquivada), todos desmarcados.
 * - sem `targetListId`: cria uma nova lista ativa;
 * - com `targetListId`: junta na lista ativa indicada, sem duplicar nomes.
 * A lista de origem não é alterada.
 */
export async function reuseList(sourceListId: number, targetListId?: number): Promise<ReuseResult> {
  return db.transaction('rw', [db.lists, db.items, db.categories, db.suggestions], async () => {
    const items = await db.items.where('listId').equals(sourceListId).toArray()
    items.sort((a, b) => a.order - b.order)

    const listId = targetListId ?? (await createList(defaultListName()))
    let added = 0
    for (const { name, quantity, note, categoryId } of items) {
      const res = await addItem(listId, { name, quantity, note, categoryId })
      if (res.status === 'added') added++
    }
    return { listId, added }
  })
}
