import { normalizeName } from '../lib/text'
import { db } from './db'
import type { Suggestion } from './types'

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

function byUsage(a: Suggestion, b: Suggestion) {
  return b.count - a.count || a.key.localeCompare(b.key)
}

/**
 * Sugestões para o texto digitado, excluindo itens que já estão na lista.
 * Ordem: começa com o texto > contém em início de palavra > contém em qualquer lugar;
 * em cada faixa, os mais usados primeiro. Texto vazio = os mais usados.
 */
export async function searchSuggestions(listId: number, query: string, limit = 8): Promise<Suggestion[]> {
  const q = normalizeName(query)
  const inList = new Set(
    (await db.items.where('listId').equals(listId).toArray()).map((i) => normalizeName(i.name)),
  )
  const candidates = (await db.suggestions.toArray()).filter((s) => !inList.has(s.key) && s.key !== q)

  if (!q) return candidates.sort(byUsage).slice(0, limit)

  const rank = (s: Suggestion) => {
    if (s.key.startsWith(q)) return 0
    if (s.key.includes(` ${q}`)) return 1
    if (s.key.includes(q)) return 2
    return -1
  }
  return candidates
    .map((s) => ({ s, r: rank(s) }))
    .filter(({ r }) => r >= 0)
    .sort((a, b) => a.r - b.r || byUsage(a.s, b.s))
    .slice(0, limit)
    .map(({ s }) => s)
}

export async function deleteSuggestion(id: number): Promise<void> {
  await db.suggestions.delete(id)
}

export async function clearSuggestions(): Promise<void> {
  await db.suggestions.clear()
}
