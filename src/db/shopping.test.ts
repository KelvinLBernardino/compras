import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { db } from './db'
import { addItem } from './items'
import { createList, getMostRecentActiveListId } from './lists'
import { finishShopping, toggleItem } from './shopping'

beforeEach(async () => {
  await db.delete()
  await db.open()
})

async function listWith(names: string[]) {
  const listId = await createList('Mercado')
  const ids: number[] = []
  for (const name of names) ids.push((await addItem(listId, { name })).id)
  return { listId, ids }
}

describe('modo compra', () => {
  it('toggleItem marca e desmarca', async () => {
    const { ids } = await listWith(['Arroz'])
    await toggleItem(ids[0])
    expect((await db.items.get(ids[0]))?.checked).toBe(true)
    await toggleItem(ids[0])
    expect((await db.items.get(ids[0]))?.checked).toBe(false)
  })

  it('finalizar arquiva a lista', async () => {
    const { listId, ids } = await listWith(['Arroz'])
    await toggleItem(ids[0])
    const res = await finishShopping(listId, true)
    const list = await db.lists.get(listId)
    expect(list?.status).toBe('archived')
    expect(list?.archivedAt).toBeTypeOf('number')
    expect(res.newListId).toBeUndefined() // nada pendente
    expect(await getMostRecentActiveListId()).toBeUndefined()
  })

  it('leva os itens não comprados para uma nova lista, mantendo o histórico', async () => {
    const { listId, ids } = await listWith(['Arroz', 'Feijão', 'Café'])
    await toggleItem(ids[0])
    const { newListId } = await finishShopping(listId, true)

    expect(newListId).toBeDefined()
    const moved = await db.items.where('listId').equals(newListId!).toArray()
    expect(moved.map((i) => i.name).sort()).toEqual(['Café', 'Feijão'])
    expect(moved.every((i) => !i.checked)).toBe(true)
    expect(await db.items.where('listId').equals(listId).count()).toBe(3)
    expect(await getMostRecentActiveListId()).toBe(newListId)
  })

  it('sem carryOver não cria lista nova', async () => {
    const { listId } = await listWith(['Arroz'])
    const res = await finishShopping(listId, false)
    expect(res.newListId).toBeUndefined()
    expect(await db.lists.count()).toBe(1)
  })

  it('finalizar duas vezes não duplica nada', async () => {
    const { listId } = await listWith(['Arroz'])
    await finishShopping(listId, true)
    const again = await finishShopping(listId, true)
    expect(again.newListId).toBeUndefined()
    expect(await db.lists.count()).toBe(2)
  })
})
