import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { getMostRecentActiveListId } from '../../db/lists'

/** Ao abrir o app: vai direto para a lista ativa mais recente (ou para as listas). */
export function StartRedirect() {
  const navigate = useNavigate()

  useEffect(() => {
    void getMostRecentActiveListId().then((id) => {
      navigate(id !== undefined ? `/lista/${id}` : '/listas', { replace: true })
    })
  }, [navigate])

  return null
}
