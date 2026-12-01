import { db } from './db'

export function defaultListName(date = new Date()): string {
  const d = date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
  return `Compras ${d}`
}

export async function createList(name: string): Promise<number> {
  const now = Date.now()
  return db.lists.add({
    name: name.trim() || defaultListName(),
    status: 'active',
    createdAt: now,
    updatedAt: now,
  })
}

export async function renameList(id: number, name: string): Promise<void> {
  const trimmed = name.trim()
  if (!trimmed) return
  await db.lists.update(id, { name: trimmed, updatedAt: Date.now() })
}

/** Exclui a lista e todos os seus itens. */
export async function deleteList(id: number): Promise<void> {
  await db.transaction('rw', db.lists, db.items, async () => {
    await db.items.where('listId').equals(id).delete()
    await db.lists.delete(id)
  })
}

/** Marca a lista como alterada agora (define qual é a "mais recente"). */
export async function touchList(id: number): Promise<void> {
  await db.lists.update(id, { updatedAt: Date.now() })
}

/** Lista ativa alterada mais recentemente — onde o app abre. */
export async function getMostRecentActiveListId(): Promise<number | undefined> {
  const list = await db.lists
    .orderBy('updatedAt')
    .reverse()
    .filter((l) => l.status === 'active')
    .first()
  return list?.id
}
