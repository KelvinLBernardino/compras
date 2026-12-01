import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { db } from './db'
import { addItem, getFallbackCategoryId, removeItem, updateItem } from './items'
import { createList, deleteList, getMostRecentActiveListId, renameList } from './lists'

beforeEach(async () => {
  await db.delete()
  await db.open() // recria o banco com as categorias padrão
})

async function categoryId(name: string) {
  const c = await db.categories.filter((c) => c.name === name).first()
  return c!.id
}

describe('listas', () => {
  it('cria com nome padrão quando vazio e renomeia', async () => {
    const id = await createList('   ')
    expect((await db.lists.get(id))?.name).toMatch(/^Compras \d{2}\/\d{2}$/)
    await renameList(id, ' Mercado ')
    expect((await db.lists.get(id))?.name).toBe('Mercado')
  })

  it('excluir remove também os itens', async () => {
    const id = await createList('A')
    await addItem(id, { name: 'Arroz' })
    await deleteList(id)
    expect(await db.items.count()).toBe(0)
  })

  it('a lista mais recente é a última alterada', async () => {
    const a = await createList('A')
    const b = await createList('B')
    await new Promise((r) => setTimeout(r, 5))
    await addItem(a, { name: 'Café' })
    expect(await getMostRecentActiveListId()).toBe(a)
    await new Promise((r) => setTimeout(r, 5))
    await addItem(b, { name: 'Leite' })
    expect(await getMostRecentActiveListId()).toBe(b)
  })

  it('ignora listas arquivadas', async () => {
    const a = await createList('A')
    await db.lists.update(a, { status: 'archived' })
    expect(await getMostRecentActiveListId()).toBeUndefined()
  })
})

describe('itens', () => {
  it('sem categoria e sem histórico vai para "Outros"', async () => {
    const list = await createList('L')
    const res = await addItem(list, { name: 'Coisa nova' })
    expect((await db.items.get(res.id))?.categoryId).toBe(await getFallbackCategoryId())
  })

  it('não duplica itens com o mesmo nome (ignorando acento e caixa)', async () => {
    const list = await createList('L')
    const first = await addItem(list, { name: 'Pão francês' })
    const again = await addItem(list, { name: '  pao FRANCES ' })
    expect(again).toEqual({ status: 'exists', id: first.id })
    expect(await db.items.count()).toBe(1)
  })

  it('readicionar um item marcado o desmarca', async () => {
    const list = await createList('L')
    const { id } = await addItem(list, { name: 'Ovos' })
    await db.items.update(id, { checked: true })
    await addItem(list, { name: 'ovos' })
    expect((await db.items.get(id))?.checked).toBe(false)
  })

  it('lembra a categoria do item para as próximas listas', async () => {
    const hortifruti = await categoryId('Hortifrúti')
    const l1 = await createList('L1')
    const { id } = await addItem(l1, { name: 'Banana' })
    await updateItem(id, { categoryId: hortifruti })

    const l2 = await createList('L2')
    const res = await addItem(l2, { name: 'banana' })
    expect((await db.items.get(res.id))?.categoryId).toBe(hortifruti)

    const s = await db.suggestions.where('key').equals('banana').first()
    expect(s?.count).toBe(2) // editar não conta como uso
  })

  it('edição limpa campos opcionais vazios e remove item', async () => {
    const list = await createList('L')
    const { id } = await addItem(list, { name: 'Leite', quantity: '2', note: 'integral' })
    await updateItem(id, { quantity: '  ', note: 'desnatado' })
    const item = await db.items.get(id)
    expect(item?.quantity).toBeUndefined()
    expect(item?.note).toBe('desnatado')
    await removeItem(id)
    expect(await db.items.get(id)).toBeUndefined()
  })

  it('rejeita nome vazio', async () => {
    const list = await createList('L')
    await expect(addItem(list, { name: '   ' })).rejects.toThrow()
  })
})
