import type { Category, Item } from '../../db/types'

export interface ItemGroup {
  category: Pick<Category, 'id' | 'name' | 'color'>
  items: Item[]
}

const UNKNOWN_CATEGORY = { id: -1, name: 'Sem categoria', color: '#9e9e9e' }

/**
 * Agrupa itens por categoria, na ordem das categorias (ordem do mercado).
 * Dentro do grupo, ordem de inclusão; com `checkedLast`, marcados vão para o fim.
 */
export function groupByCategory(
  items: Item[],
  categories: Category[],
  { checkedLast = false } = {},
): ItemGroup[] {
  const byCategory = new Map<number, Item[]>()
  for (const item of items) {
    const group = byCategory.get(item.categoryId) ?? []
    group.push(item)
    byCategory.set(item.categoryId, group)
  }

  const groups: ItemGroup[] = []
  for (const category of categories) {
    const group = byCategory.get(category.id)
    if (group) groups.push({ category, items: group })
    byCategory.delete(category.id)
  }
  const orphans = [...byCategory.values()].flat()
  if (orphans.length) groups.push({ category: UNKNOWN_CATEGORY, items: orphans })

  for (const g of groups) {
    g.items.sort((a, b) => (checkedLast ? Number(a.checked) - Number(b.checked) : 0) || a.order - b.order)
  }
  return groups
}
