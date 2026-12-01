export type ListStatus = 'active' | 'archived'

export interface ShoppingList {
  id: number
  name: string
  status: ListStatus
  createdAt: number
  updatedAt: number
  archivedAt?: number
}

export interface Item {
  id: number
  listId: number
  name: string
  quantity?: string
  note?: string
  categoryId: number
  checked: boolean
  order: number
  createdAt: number
}

export interface Category {
  id: number
  name: string
  color: string
  order: number
  /** Categoria fixa ("Outros"): não pode ser excluída, recebe itens órfãos. */
  locked: boolean
}

export interface Suggestion {
  id: number
  /** Nome normalizado (minúsculo, sem acento, espaços colapsados) — chave única. */
  key: string
  /** Nome como o usuário digitou pela última vez. */
  name: string
  categoryId: number
  count: number
  lastUsedAt: number
}

export interface Meta {
  key: string
  value: unknown
}
