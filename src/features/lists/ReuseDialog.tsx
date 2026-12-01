import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { Modal } from '../../components/Modal'
import { db } from '../../db/db'
import { reuseList } from '../../db/reuse'

interface ReuseDialogProps {
  open: boolean
  sourceListId: number
  onDone: (targetListId: number) => void
  onClose: () => void
}

/** Escolhe o destino ao reutilizar: lista nova ou juntar numa lista ativa. */
export function ReuseDialog({ open, sourceListId, onDone, onClose }: ReuseDialogProps) {
  return (
    <Modal open={open} title="Reutilizar lista" onClose={onClose}>
      <ReuseForm sourceListId={sourceListId} onDone={onDone} onClose={onClose} />
    </Modal>
  )
}

const NEW_LIST = 'new'

function ReuseForm({ sourceListId, onDone, onClose }: Omit<ReuseDialogProps, 'open'>) {
  const activeLists = useLiveQuery(async () => {
    const lists = await db.lists.where('status').equals('active').toArray()
    return lists.sort((a, b) => b.updatedAt - a.updatedAt)
  })
  const [target, setTarget] = useState<string>()

  if (!activeLists) return null
  // Padrão: juntar na lista ativa mais recente, se existir.
  const selected = target ?? (activeLists[0] ? String(activeLists[0].id) : NEW_LIST)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const { listId } = await reuseList(sourceListId, selected === NEW_LIST ? undefined : Number(selected))
    onDone(listId)
  }

  return (
    <form className="form" onSubmit={handleSubmit}>
      <p className="dialog-text dialog-text--muted">Os itens entram desmarcados. Onde colocá-los?</p>
      <div className="options" role="radiogroup">
        {activeLists.map((list) => (
          <label key={list.id} className="check-field">
            <input
              type="radio"
              name="target"
              value={list.id}
              checked={selected === String(list.id)}
              onChange={(e) => setTarget(e.target.value)}
            />
            Juntar em “{list.name}”
          </label>
        ))}
        <label className="check-field">
          <input
            type="radio"
            name="target"
            value={NEW_LIST}
            checked={selected === NEW_LIST}
            onChange={(e) => setTarget(e.target.value)}
          />
          Criar uma lista nova
        </label>
      </div>
      <div className="form__actions">
        <button type="button" className="btn" onClick={onClose}>
          Cancelar
        </button>
        <button type="submit" className="btn btn--primary">
          Reutilizar
        </button>
      </div>
    </form>
  )
}
