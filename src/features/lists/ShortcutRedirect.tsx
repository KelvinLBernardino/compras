import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { createList, defaultListName, getMostRecentActiveListId } from '../../db/lists'

/**
 * Destino dos atalhos do ícone do app (pressionar e segurar):
 * - "add":  abre a lista ativa mais recente com o campo de adicionar em foco
 *           (cria uma lista se não houver nenhuma ativa);
 * - "shop": abre o modo compra da lista ativa mais recente.
 */
export function ShortcutRedirect({ action }: { action: 'add' | 'shop' }) {
  const navigate = useNavigate()
  const started = useRef(false)

  useEffect(() => {
    // Evita criar duas listas no StrictMode (efeito roda duas vezes em dev).
    if (started.current) return
    started.current = true

    void (async () => {
      let id = await getMostRecentActiveListId()
      if (action === 'shop') {
        navigate(id !== undefined ? `/lista/${id}/compras` : '/listas', { replace: true })
        return
      }
      id ??= await createList(defaultListName())
      navigate(`/lista/${id}?foco=1`, { replace: true })
    })()
  }, [action, navigate])

  return null
}
