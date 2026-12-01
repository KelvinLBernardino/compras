import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { db } from './db'
import { addItem } from './items'
import { createList } from './lists'
import { reuseList } from './reuse'
import { finishShopping, toggleItem } from './shopping'

beforeEach(async () => {
  await db.delete()
  await db.open()
})

async function archivedList() {
  const listId = await createList('Mês passado')
  const a = await addItem(listId, { name: 'Arroz', quantity: '5 kg' })
  await addItem(listId, { name: 'Café', note: 'extraforte' })
  await toggleItem(a.id)
  await finishShopping(listId, false)
  return listId
}

describe('reutilizar lista', () => {
  it('cria nova lista ativa com os itens desmarcados, preservando detalhes', async () => {
    const source = await archivedList()
    const { listId, added } = await reuseList(source)

    expect(listId).not.toBe(source)
    expect(added).toBe(2)
    expect((await db.lists.get(listId))?.status).toBe('active')

    const items = await db.items.where('listId').equals(listId).toArray()
    expect(items.every((i) => !i.checked)).toBe(true)
    expect(items.find((i) => i.name === 'Arroz')?.quantity).toBe('5 kg')
    expect(items.find((i) => i.name === 'Café')?.note).toBe('extraforte')
  })

  it('não altera a lista de origem', async () => {
    const source = await archivedList()
    await reuseList(source)
    expect((await db.lists.get(source))?.status).toBe('archived')
    const original = await db.items.where('listId').equals(source).toArray()
    expect(original.filter((i) => i.checked).map((i) => i.name)).toEqual(['Arroz'])
  })

  it('junta numa lista ativa existente sem duplicar', async () => {
    const source = await archivedList()
    const target = await createList('Atual')
    await addItem(target, { name: 'café' })
    await addItem(target, { name: 'Leite' })

    const { listId, added } = await reuseList(source, target)
    expect(listId).toBe(target)
    expect(added).toBe(1)
    const names = (await db.items.where('listId').equals(target).toArray()).map((i) => i.name).sort()
    expect(names).toEqual(['Arroz', 'Leite', 'café'])
  })
})
