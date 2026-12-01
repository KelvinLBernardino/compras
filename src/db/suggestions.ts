import { normalizeName } from '../lib/text'
import { db } from './db'

/**
 * Registra/atualiza o item no histórico de sugestões.
 * Deve ser chamado dentro de uma transação que inclua `db.suggestions`.
 * @param increment conta como mais um uso (true ao adicionar; false ao só editar)
 */
export async function recordSuggestion(name: string, categoryId: number, increment: boolean) {
  const key = normalizeName(name)
  if (!key) return
  const now = Date.now()
  const existing = await db.suggestions.where('key').equals(key).first()
  if (existing) {
    await db.suggestions.update(existing.id, {
      name,
      categoryId,
      count: existing.count + (increment ? 1 : 0),
      lastUsedAt: now,
    })
  } else {
    await db.suggestions.add({ key, name, categoryId, count: 1, lastUsedAt: now })
  }
}
