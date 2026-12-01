import type { Category } from './types'

/** Nome da categoria fixa que recebe itens sem categoria. */
export const FALLBACK_CATEGORY_NAME = 'Outros'

/** Categorias iniciais, na ordem típica de um mercado. Editáveis pelo usuário. */
export const DEFAULT_CATEGORIES: Omit<Category, 'id'>[] = [
  { name: 'Hortifrúti', color: '#43a047', order: 0, locked: false },
  { name: 'Açougue', color: '#e53935', order: 1, locked: false },
  { name: 'Padaria', color: '#f9a825', order: 2, locked: false },
  { name: 'Laticínios', color: '#29b6f6', order: 3, locked: false },
  { name: 'Mercearia', color: '#8d6e63', order: 4, locked: false },
  { name: 'Bebidas', color: '#7e57c2', order: 5, locked: false },
  { name: 'Limpeza', color: '#00897b', order: 6, locked: false },
  { name: 'Higiene', color: '#ec407a', order: 7, locked: false },
  { name: FALLBACK_CATEGORY_NAME, color: '#757575', order: 8, locked: true },
]
