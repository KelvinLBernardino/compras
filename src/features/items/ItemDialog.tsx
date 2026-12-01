import { useState } from 'react'
import { Modal } from '../../components/Modal'
import { removeItem, updateItem } from '../../db/items'
import type { Category, Item } from '../../db/types'

interface ItemDialogProps {
  item: Item | undefined
  categories: Category[]
  onClose: () => void
}

/** Edição de um item: nome, quantidade, observação, categoria; ou remoção. */
export function ItemDialog({ item, categories, onClose }: ItemDialogProps) {
  return (
    <Modal open={!!item} title="Editar item" onClose={onClose}>
      {item && <ItemForm key={item.id} item={item} categories={categories} onClose={onClose} />}
    </Modal>
  )
}

function ItemForm({ item, categories, onClose }: { item: Item; categories: Category[]; onClose: () => void }) {
  const [name, setName] = useState(item.name)
  const [quantity, setQuantity] = useState(item.quantity ?? '')
  const [note, setNote] = useState(item.note ?? '')
  const [categoryId, setCategoryId] = useState(item.categoryId)

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) return
    await updateItem(item.id, { name, quantity, note, categoryId })
    onClose()
  }

  async function handleRemove() {
    await removeItem(item.id)
    onClose()
  }

  return (
    <form className="form" onSubmit={handleSave}>
      <label className="field">
        <span className="field__label">Nome</span>
        <input className="input" value={name} onChange={(e) => setName(e.target.value)} autoCapitalize="sentences" />
      </label>

      <div className="form__row">
        <label className="field">
          <span className="field__label">Quantidade</span>
          <input
            className="input"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            placeholder="ex.: 2 kg"
          />
        </label>
        <label className="field">
          <span className="field__label">Categoria</span>
          <select className="input" value={categoryId} onChange={(e) => setCategoryId(Number(e.target.value))}>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      <label className="field">
        <span className="field__label">Observação</span>
        <input
          className="input"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="ex.: marca X, sem lactose"
          autoCapitalize="sentences"
        />
      </label>

      <div className="form__actions">
        <button type="button" className="btn btn--danger" onClick={handleRemove}>
          Remover
        </button>
        <span className="spacer" />
        <button type="button" className="btn" onClick={onClose}>
          Cancelar
        </button>
        <button type="submit" className="btn btn--primary" disabled={!name.trim()}>
          Salvar
        </button>
      </div>
    </form>
  )
}
