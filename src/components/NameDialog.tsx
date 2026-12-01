import { useState } from 'react'
import { Modal } from './Modal'

interface NameDialogProps {
  open: boolean
  title: string
  initialValue: string
  confirmLabel: string
  onConfirm: (value: string) => void
  onClose: () => void
}

/** Modal com um único campo de texto (criar/renomear lista). */
export function NameDialog(props: NameDialogProps) {
  return (
    <Modal open={props.open} title={props.title} onClose={props.onClose}>
      <NameForm {...props} />
    </Modal>
  )
}

function NameForm({ initialValue, confirmLabel, onConfirm, onClose }: NameDialogProps) {
  const [value, setValue] = useState(initialValue)
  return (
    <form
      className="form"
      onSubmit={(e) => {
        e.preventDefault()
        if (!value.trim()) return
        onConfirm(value)
      }}
    >
      <input
        className="input"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onFocus={(e) => e.target.select()}
        autoFocus
        enterKeyHint="done"
      />
      <div className="form__actions">
        <button type="button" className="btn" onClick={onClose}>
          Cancelar
        </button>
        <button type="submit" className="btn btn--primary" disabled={!value.trim()}>
          {confirmLabel}
        </button>
      </div>
    </form>
  )
}
