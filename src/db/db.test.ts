import 'fake-indexeddb/auto'
import { afterEach, describe, expect, it } from 'vitest'
import { ComprasDB } from './db'
import { DEFAULT_CATEGORIES, FALLBACK_CATEGORY_NAME } from './seed'

let current: ComprasDB | undefined

function openTestDb() {
  current = new ComprasDB(`test-${Math.random()}`)
  return current
}

afterEach(async () => {
  await current?.delete()
})

describe('ComprasDB', () => {
  it('cria as categorias padrão na primeira abertura, em ordem', async () => {
    const db = openTestDb()
    const categories = await db.categories.orderBy('order').toArray()
    expect(categories.map((c) => c.name)).toEqual(DEFAULT_CATEGORIES.map((c) => c.name))
  })

  it('apenas "Outros" é fixa', async () => {
    const db = openTestDb()
    const locked = await db.categories.filter((c) => c.locked).toArray()
    expect(locked.map((c) => c.name)).toEqual([FALLBACK_CATEGORY_NAME])
  })

  it('não duplica as categorias ao reabrir o banco', async () => {
    const db = openTestDb()
    await db.categories.count()
    db.close()
    await db.open()
    expect(await db.categories.count()).toBe(DEFAULT_CATEGORIES.length)
  })

  it('impede sugestões duplicadas pela chave normalizada', async () => {
    const db = openTestDb()
    const base = { name: 'Arroz', categoryId: 1, count: 1, lastUsedAt: 0 }
    await db.suggestions.add({ ...base, key: 'arroz' })
    await expect(db.suggestions.add({ ...base, key: 'arroz' })).rejects.toThrow()
  })
})
