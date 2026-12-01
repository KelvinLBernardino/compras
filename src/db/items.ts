import { normalizeName } from '../lib/text'
import { db } from './db'
import { recordSuggestion } from './suggestions'

export interface ItemInput {
  name: string
  quantity?: string
  note?: string
  categoryId?: number
}

export type AddItemResult =
  | { status: 'added'; id: number }
  /** Já havia um item com o mesmo nome na lista (se estava marcado, foi desmarcado). */
  | { status: 'exists'; id: number }

function clean(value: string | undefined): string | undefined {
  const v = value?.replace(/\s+/g, ' ').trim()
  return v ? v : undefined
}

export async function getFallbackCategoryId(): Promise<number> {
  const fallback = await db.categories.filter((c) => c.locked).first()
  if (!fallback) throw new Error('Categoria fixa "Outros" não encontrada')
  return fallback.id
}

/**
 * Adiciona um item à lista. Se não for informada a categoria, usa a última
 * categoria usada para esse nome (sugestões) ou "Outros".
 * Não duplica: se o item já estiver na lista, apenas o retorna.
 */
export async function addItem(listId: number, input: ItemInput): Promise<AddItemResult> {
  const name = clean(input.name)
  if (!name) throw new Error('O nome do item é obrigatório')
  const key = normalizeName(name)

  return db.transaction('rw', [db.items, db.lists, db.categories, db.suggestions], async () => {
    const existing = await db.items
      .where('listId')
      .equals(listId)
      .filter((i) => normalizeName(i.name) === key)
      .first()
    if (existing) {
      if (existing.checked) await db.items.update(existing.id, { checked: false })
      return { status: 'exists', id: existing.id } as const
    }

    let categoryId = input.categoryId
    if (categoryId === undefined) {
      const suggestion = await db.suggestions.where('key').equals(key).first()
      const suggested = suggestion && (await db.categories.get(suggestion.categoryId))
      categoryId = suggested ? suggested.id : await getFallbackCategoryId()
    }

    const now = Date.now()
    const id = await db.items.add({
      listId,
      name,
      quantity: clean(input.quantity),
      note: clean(input.note),
      categoryId,
      checked: false,
      order: now,
      createdAt: now,
    })
    await recordSuggestion(name, categoryId, true)
    await db.lists.update(listId, { updatedAt: now })
    return { status: 'added', id } as const
  })
}

export async function updateItem(id: number, changes: Partial<ItemInput>): Promise<void> {
  await db.transaction('rw', [db.items, db.lists, db.suggestions], async () => {
    const item = await db.items.get(id)
    if (!item) return

    const name = changes.name !== undefined ? (clean(changes.name) ?? item.name) : item.name
    const categoryId = changes.categoryId ?? item.categoryId
    await db.items.update(id, {
      name,
      categoryId,
      quantity: changes.quantity !== undefined ? clean(changes.quantity) : item.quantity,
      note: changes.note !== undefined ? clean(changes.note) : item.note,
    })

    // Aprende a categoria escolhida para esse nome, sem contar como novo uso.
    if (name !== item.name || categoryId !== item.categoryId) {
      await recordSuggestion(name, categoryId, false)
    }
    await db.lists.update(item.listId, { updatedAt: Date.now() })
  })
}

export async function removeItem(id: number): Promise<void> {
  await db.transaction('rw', db.items, db.lists, async () => {
    const item = await db.items.get(id)
    if (!item) return
    await db.items.delete(id)
    await db.lists.update(item.listId, { updatedAt: Date.now() })
  })
}
