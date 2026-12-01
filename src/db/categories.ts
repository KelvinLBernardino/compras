import { normalizeName } from '../lib/text'
import { db } from './db'
import { getFallbackCategoryId } from './items'
import type { Category } from './types'

/** Cores oferecidas ao criar/editar categorias. */
export const CATEGORY_COLORS = [
  '#43a047', '#e53935', '#f9a825', '#29b6f6', '#8d6e63', '#7e57c2',
  '#00897b', '#ec407a', '#fb8c00', '#3949ab', '#c0ca33', '#757575',
]

export class CategoryError extends Error {}

async function sorted(): Promise<Category[]> {
  return db.categories.orderBy('order').toArray()
}

/** Regrava `order` como 0..n-1 na sequência dada. */
async function saveOrder(categories: Category[]) {
  await Promise.all(categories.map((c, order) => (c.order === order ? null : db.categories.update(c.id, { order }))))
}

async function assertUniqueName(name: string, ignoreId?: number) {
  const key = normalizeName(name)
  const clash = await db.categories.filter((c) => c.id !== ignoreId && normalizeName(c.name) === key).first()
  if (clash) throw new CategoryError(`Já existe a categoria “${clash.name}”`)
}

/** Cria a categoria antes de "Outros" (se "Outros" for a última). */
export async function createCategory(name: string, color: string): Promise<number> {
  const trimmed = name.trim()
  if (!trimmed) throw new CategoryError('Informe o nome da categoria')
  return db.transaction('rw', db.categories, async () => {
    await assertUniqueName(trimmed)
    const all = await sorted()
    const id = await db.categories.add({ name: trimmed, color, order: all.length, locked: false })
    const created = (await db.categories.get(id))!
    const last = all.at(-1)
    const ordered = last?.locked ? [...all.slice(0, -1), created, last] : [...all, created]
    await saveOrder(ordered)
    return id
  })
}

export async function updateCategory(id: number, changes: { name?: string; color?: string }): Promise<void> {
  await db.transaction('rw', db.categories, async () => {
    const name = changes.name?.trim()
    if (changes.name !== undefined && !name) throw new CategoryError('Informe o nome da categoria')
    if (name) await assertUniqueName(name, id)
    await db.categories.update(id, { ...(name && { name }), ...(changes.color && { color: changes.color }) })
  })
}

/** Move uma posição para cima (-1) ou para baixo (+1) na ordem do mercado. */
export async function moveCategory(id: number, direction: -1 | 1): Promise<void> {
  await db.transaction('rw', db.categories, async () => {
    const all = await sorted()
    const index = all.findIndex((c) => c.id === id)
    const target = index + direction
    if (index < 0 || target < 0 || target >= all.length) return
    ;[all[index], all[target]] = [all[target], all[index]]
    await saveOrder(all)
  })
}

/** Exclui a categoria; itens e sugestões dela passam para "Outros". */
export async function deleteCategory(id: number): Promise<void> {
  await db.transaction('rw', [db.categories, db.items, db.suggestions], async () => {
    const category = await db.categories.get(id)
    if (!category) return
    if (category.locked) throw new CategoryError(`“${category.name}” não pode ser excluída`)
    const fallbackId = await getFallbackCategoryId()
    await db.items.where('categoryId').equals(id).modify({ categoryId: fallbackId })
    await db.suggestions.filter((s) => s.categoryId === id).modify({ categoryId: fallbackId })
    await db.categories.delete(id)
    await saveOrder(await sorted())
  })
}

export async function countItemsInCategory(id: number): Promise<number> {
  return db.items.where('categoryId').equals(id).count()
}
