import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { createCategory, deleteCategory, moveCategory, updateCategory } from './categories'
import { db } from './db'
import { addItem, getFallbackCategoryId } from './items'
import { createList } from './lists'
import { searchSuggestions } from './suggestions'

beforeEach(async () => {
  await db.delete()
  await db.open()
})

const names = async () => (await db.categories.orderBy('order').toArray()).map((c) => c.name)
const idOf = async (name: string) => (await db.categories.filter((c) => c.name === name).first())!.id

describe('categorias', () => {
  it('nova categoria entra antes de "Outros"', async () => {
    await createCategory('Pet', '#fb8c00')
    expect((await names()).slice(-2)).toEqual(['Pet', 'Outros'])
  })

  it('não permite nome duplicado (ignorando acento/caixa) nem vazio', async () => {
    await expect(createCategory('hortifruti', '#000')).rejects.toThrow(/Já existe/)
    await expect(createCategory('  ', '#000')).rejects.toThrow()
    await expect(updateCategory(await idOf('Padaria'), { name: 'AÇOUGUE' })).rejects.toThrow(/Já existe/)
  })

  it('renomeia e troca a cor', async () => {
    const id = await idOf('Padaria')
    await updateCategory(id, { name: 'Pães', color: '#123456' })
    const c = await db.categories.get(id)
    expect(c).toMatchObject({ name: 'Pães', color: '#123456' })
  })

  it('reordena para cima e para baixo, sem passar dos limites', async () => {
    await moveCategory(await idOf('Açougue'), -1)
    expect((await names()).slice(0, 2)).toEqual(['Açougue', 'Hortifrúti'])
    await moveCategory(await idOf('Açougue'), -1) // já é o primeiro
    expect((await names())[0]).toBe('Açougue')
    await moveCategory(await idOf('Açougue'), 1)
    expect((await names()).slice(0, 2)).toEqual(['Hortifrúti', 'Açougue'])
  })

  it('excluir move itens e sugestões para "Outros"', async () => {
    const padaria = await idOf('Padaria')
    const list = await createList('L')
    const { id } = await addItem(list, { name: 'Pão', categoryId: padaria })
    await deleteCategory(padaria)

    const fallback = await getFallbackCategoryId()
    expect((await db.items.get(id))?.categoryId).toBe(fallback)
    expect((await db.suggestions.where('key').equals('pao').first())?.categoryId).toBe(fallback)
    expect(await names()).not.toContain('Padaria')
    const orders = (await db.categories.orderBy('order').toArray()).map((c) => c.order)
    expect(orders).toEqual(orders.map((_, i) => i))
  })

  it('"Outros" não pode ser excluída', async () => {
    await expect(deleteCategory(await getFallbackCategoryId())).rejects.toThrow(/não pode/)
  })
})

describe('sugestões', () => {
  async function seed() {
    const old = await createList('Antiga')
    for (const n of ['Arroz', 'Arroz integral', 'Farinha de arroz', 'Leite', 'Leite condensado']) {
      await addItem(old, { name: n })
    }
    // "Leite" usado mais vezes
    const other = await createList('Outra')
    await addItem(other, { name: 'Leite' })
    return createList('Atual')
  }

  it('prioriza início do nome, depois início de palavra, depois uso', async () => {
    const list = await seed()
    const res = await searchSuggestions(list, 'arr')
    expect(res.map((s) => s.name)).toEqual(['Arroz', 'Arroz integral', 'Farinha de arroz'])
  })

  it('ignora acentos e não sugere o que já está na lista', async () => {
    const list = await seed()
    await addItem(list, { name: 'Arroz' })
    const res = await searchSuggestions(list, 'ÁRR')
    expect(res.map((s) => s.name)).toEqual(['Arroz integral', 'Farinha de arroz'])
  })

  it('sem texto: mais usados primeiro', async () => {
    const list = await seed()
    const res = await searchSuggestions(list, '', 2)
    expect(res[0].name).toBe('Leite')
    expect(res).toHaveLength(2)
  })

  it('não sugere exatamente o que foi digitado', async () => {
    const list = await seed()
    const res = await searchSuggestions(list, 'leite')
    expect(res.map((s) => s.name)).toEqual(['Leite condensado'])
  })
})
