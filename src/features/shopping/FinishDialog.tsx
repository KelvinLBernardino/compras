import { useState } from 'react'
import { Modal } from '../../components/Modal'
import type { Item } from '../../db/types'
import { pluralize } from '../../lib/format'

interface FinishDialogProps {
  open: boolean
  items: Item[]
  onConfirm: (carryOver: boolean) => void
  onClose: () => void
}

export function FinishDialog({ open, items, onConfirm, onClose }: FinishDialogProps) {
  return (
    <Modal open={open} title="Finalizar compra" onClose={onClose}>
      <FinishForm items={items} onConfirm={onConfirm} onClose={onClose} />
    </Modal>
  )
}

const MAX_LISTED = 6

function FinishForm({ items, onConfirm, onClose }: Omit<FinishDialogProps, 'open'>) {
  const pending = items.filter((i) => !i.checked)
  const checked = items.length - pending.length
  const [carryOver, setCarryOver] = useState(true)

  return (
    <form
      className="form"
      onSubmit={(e) => {
        e.preventDefault()
        onConfirm(carryOver)
      }}
    >
      <p className="dialog-text">
        Você marcou {checked} de {pluralize(items.length, 'item', 'itens')}. A lista será arquivada.
      </p>

      {pending.length > 0 && (
        <>
          <p className="dialog-text dialog-text--muted">
            Não comprados:{' '}
            {pending
              .slice(0, MAX_LISTED)
              .map((i) => i.name)
              .join(', ')}
            {pending.length > MAX_LISTED && ` e mais ${pending.length - MAX_LISTED}`}
          </p>
          <label className="check-field">
            <input type="checkbox" checked={carryOver} onChange={(e) => setCarryOver(e.target.checked)} />
            Levar {pluralize(pending.length, 'item não comprado', 'itens não comprados')} para uma nova lista
          </label>
        </>
      )}

      <div className="form__actions">
        <button type="button" className="btn" onClick={onClose}>
          Cancelar
        </button>
        <button type="submit" className="btn btn--primary">
          Finalizar
        </button>
      </div>
    </form>
  )
}
