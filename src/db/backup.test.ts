import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import {
  BACKUP_VERSION,
  backupFileName,
  createBackup,
  getLastBackupAt,
  markBackupDone,
  parseBackup,
  restoreBackup,
  summarizeBackup,
} from './backup'
import { createCategory } from './categories'
import { db } from './db'
import { addItem } from './items'
import { createList } from './lists'
import { finishShopping, toggleItem } from './shopping'

beforeEach(async () => {
  await db.delete()
  await db.open()
})

async function seed() {
  await createCategory('Pet', '#fb8c00')
  const old = await createList('Novembro')
  const { id } = await addItem(old, { name: 'Arroz', quantity: '5 kg' })
  await toggleItem(id)
  await finishShopping(old, false)
  const current = await createList('Dezembro')
  await addItem(current, { name: 'Café', note: 'extraforte' })
}

async function snapshot() {
  return {
    lists: await db.lists.toArray(),
    items: await db.items.toArray(),
    categories: await db.categories.toArray(),
    suggestions: await db.suggestions.toArray(),
  }
}

describe('backup', () => {
  it('exporta e restaura tudo igual (ida e volta pelo JSON)', async () => {
    await seed()
    const before = await snapshot()
    const text = JSON.stringify(await createBackup())

    // bagunça os dados atuais
    await db.lists.clear()
    await addItem(await createList('Lixo'), { name: 'Qualquer' })

    await restoreBackup(parseBackup(text))
    expect(await snapshot()).toEqual(before)
  })

  it('resume o conteúdo do backup', async () => {
    await seed()
    const summary = summarizeBackup(await createBackup())
    expect(summary).toEqual({ activeLists: 1, archivedLists: 1, items: 2, categories: 10 })
  })

  it('restaurar define o último backup como a data do arquivo', async () => {
    await seed()
    const backup = await createBackup()
    backup.exportedAt = 1_700_000_000_000
    await restoreBackup(backup)
    expect(await getLastBackupAt()).toBe(1_700_000_000_000)
  })

  it('registra o último backup', async () => {
    expect(await getLastBackupAt()).toBeUndefined()
    await markBackupDone(123)
    expect(await getLastBackupAt()).toBe(123)
  })

  it('nome do arquivo com a data', () => {
    expect(backupFileName(new Date(2026, 11, 1))).toBe('compras-backup-2026-12-01.json')
  })
})

describe('validação do arquivo', () => {
  const valid = async () => JSON.parse(JSON.stringify(await createBackup()))

  it('rejeita arquivo que não é JSON', () => {
    expect(() => parseBackup('isto não é json')).toThrow(/JSON inválido/)
  })

  it('rejeita JSON de outro app', () => {
    expect(() => parseBackup(JSON.stringify({ foo: 1 }))).toThrow(/não é um backup do app/)
  })

  it('rejeita versão mais nova', async () => {
    const b = await valid()
    b.version = BACKUP_VERSION + 1
    expect(() => parseBackup(JSON.stringify(b))).toThrow(/versão mais nova/)
  })

  it('rejeita dados corrompidos', async () => {
    await seed()
    const b = await valid()
    delete b.data.items[0].name
    expect(() => parseBackup(JSON.stringify(b))).toThrow(/items/)
  })

  it('rejeita backup sem a categoria "Outros"', async () => {
    const b = await valid()
    b.data.categories = b.data.categories.filter((c: { locked: boolean }) => !c.locked)
    expect(() => parseBackup(JSON.stringify(b))).toThrow(/Outros/)
  })

  it('arquivo inválido não altera os dados atuais', async () => {
    await seed()
    const before = await snapshot()
    expect(() => parseBackup('{}')).toThrow()
    expect(await snapshot()).toEqual(before)
  })
})
