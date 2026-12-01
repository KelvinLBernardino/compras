import Dexie, { type EntityTable } from 'dexie'
import { DEFAULT_CATEGORIES } from './seed'
import type { Category, Item, Meta, ShoppingList, Suggestion } from './types'

export const SCHEMA_VERSION = 1

export class ComprasDB extends Dexie {
  lists!: EntityTable<ShoppingList, 'id'>
  items!: EntityTable<Item, 'id'>
  categories!: EntityTable<Category, 'id'>
  suggestions!: EntityTable<Suggestion, 'id'>
  meta!: EntityTable<Meta, 'key'>

  constructor(name = 'compras') {
    super(name)

    // Só campos usados em consultas são indexados.
    // Para mudar o schema: adicione this.version(2)... sem alterar a versão 1.
    this.version(SCHEMA_VERSION).stores({
      lists: '++id, status, updatedAt',
      items: '++id, listId, categoryId',
      categories: '++id, order',
      suggestions: '++id, &key, count',
      meta: 'key',
    })

    // Executado apenas na criação do banco (primeira abertura).
    this.on('populate', async (tx) => {
      await tx.table('categories').bulkAdd(DEFAULT_CATEGORIES)
    })
  }
}

export const db = new ComprasDB()
