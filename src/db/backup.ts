import { db } from './db'
import type { Category, Item, ShoppingList, Suggestion } from './types'

/** Versão do formato do arquivo de backup (não do banco). */
export const BACKUP_VERSION = 1
const APP_ID = 'compras'
const LAST_BACKUP_KEY = 'lastBackupAt'

export interface BackupData {
  lists: ShoppingList[]
  items: Item[]
  categories: Category[]
  suggestions: Suggestion[]
}

export interface BackupFile {
  app: typeof APP_ID
  version: number
  exportedAt: number
  data: BackupData
}

export class BackupError extends Error {}

export async function createBackup(): Promise<BackupFile> {
  return db.transaction('r', [db.lists, db.items, db.categories, db.suggestions], async () => ({
    app: APP_ID,
    version: BACKUP_VERSION,
    exportedAt: Date.now(),
    data: {
      lists: await db.lists.toArray(),
      items: await db.items.toArray(),
      categories: await db.categories.toArray(),
      suggestions: await db.suggestions.toArray(),
    },
  }))
}

export function backupFileName(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `compras-backup-${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}.json`
}

// ---------- Validação ----------

type Check = (v: Record<string, unknown>) => boolean
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null
const num = (v: unknown) => typeof v === 'number' && Number.isFinite(v)
const str = (v: unknown) => typeof v === 'string'
const optStr = (v: unknown) => v === undefined || str(v)

const checks: Record<keyof BackupData, Check> = {
  lists: (l) =>
    num(l.id) && str(l.name) && (l.status === 'active' || l.status === 'archived') && num(l.createdAt) &&
    num(l.updatedAt) && (l.archivedAt === undefined || num(l.archivedAt)),
  items: (i) =>
    num(i.id) && num(i.listId) && str(i.name) && optStr(i.quantity) && optStr(i.note) && num(i.categoryId) &&
    typeof i.checked === 'boolean' && num(i.order) && num(i.createdAt),
  categories: (c) => num(c.id) && str(c.name) && str(c.color) && num(c.order) && typeof c.locked === 'boolean',
  suggestions: (s) =>
    num(s.id) && str(s.key) && str(s.name) && num(s.categoryId) && num(s.count) && num(s.lastUsedAt),
}

/** Lê e valida o conteúdo de um arquivo de backup. Lança BackupError com mensagem amigável. */
export function parseBackup(text: string): BackupFile {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    throw new BackupError('O arquivo não é um backup válido (JSON inválido).')
  }
  if (!isObj(raw) || raw.app !== APP_ID || !isObj(raw.data)) {
    throw new BackupError('Este arquivo não é um backup do app Compras.')
  }
  if (!num(raw.version) || (raw.version as number) > BACKUP_VERSION) {
    throw new BackupError('Backup feito por uma versão mais nova do app. Atualize o app e tente de novo.')
  }

  const data = raw.data
  for (const table of Object.keys(checks) as (keyof BackupData)[]) {
    const rows = data[table]
    if (!Array.isArray(rows) || !rows.every((r) => isObj(r) && checks[table](r))) {
      throw new BackupError(`Backup corrompido: dados de “${table}” inválidos.`)
    }
  }

  const backup = raw as unknown as BackupFile
  if (backup.data.categories.filter((c) => c.locked).length !== 1) {
    throw new BackupError('Backup corrompido: categoria “Outros” ausente.')
  }
  return backup
}

/** Substitui TODOS os dados atuais pelos do backup. */
export async function restoreBackup(backup: BackupFile): Promise<void> {
  const { lists, items, categories, suggestions } = backup.data
  await db.transaction('rw', [db.lists, db.items, db.categories, db.suggestions, db.meta], async () => {
    await Promise.all([db.lists.clear(), db.items.clear(), db.categories.clear(), db.suggestions.clear()])
    await db.lists.bulkAdd(lists)
    await db.items.bulkAdd(items)
    await db.categories.bulkAdd(categories)
    await db.suggestions.bulkAdd(suggestions)
    // Os dados agora equivalem a esse backup.
    await db.meta.put({ key: LAST_BACKUP_KEY, value: backup.exportedAt })
  })
}

export function summarizeBackup(backup: BackupFile) {
  const { lists, items, categories } = backup.data
  return {
    activeLists: lists.filter((l) => l.status === 'active').length,
    archivedLists: lists.filter((l) => l.status === 'archived').length,
    items: items.length,
    categories: categories.length,
  }
}

// ---------- Lembrete ----------

export async function markBackupDone(at = Date.now()): Promise<void> {
  await db.meta.put({ key: LAST_BACKUP_KEY, value: at })
}

export async function getLastBackupAt(): Promise<number | undefined> {
  const entry = await db.meta.get(LAST_BACKUP_KEY)
  return typeof entry?.value === 'number' ? entry.value : undefined
}
