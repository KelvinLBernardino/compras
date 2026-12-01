import { useState } from 'react'
import { Modal } from '../../components/Modal'
import {
  CATEGORY_COLORS,
  CategoryError,
  countItemsInCategory,
  createCategory,
  deleteCategory,
  updateCategory,
} from '../../db/categories'
import type { Category } from '../../db/types'
import { pluralize } from '../../lib/format'

interface CategoryDialogProps {
  open: boolean
  /** undefined = nova categoria */
  category?: Category
  onClose: () => void
}

export function CategoryDialog({ open, category, onClose }: CategoryDialogProps) {
  return (
    <Modal open={open} title={category ? 'Editar categoria' : 'Nova categoria'} onClose={onClose}>
      <CategoryForm key={category?.id ?? 'new'} category={category} onClose={onClose} />
    </Modal>
  )
}

function CategoryForm({ category, onClose }: Omit<CategoryDialogProps, 'open'>) {
  const [name, setName] = useState(category?.name ?? '')
  const [color, setColor] = useState(category?.color ?? CATEGORY_COLORS[0])
  const [error, setError] = useState<string>()

  async function run(action: () => Promise<unknown>) {
    try {
      await action()
      onClose()
    } catch (e) {
      if (e instanceof CategoryError) setError(e.message)
      else throw e
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    void run(() => (category ? updateCategory(category.id, { name, color }) : createCategory(name, color)))
  }

  async function handleDelete() {
    if (!category) return
    const count = await countItemsInCategory(category.id)
    const detail = count ? ` ${pluralize(count, 'item irá', 'itens irão')} para “Outros”.` : ''
    if (!confirm(`Excluir a categoria “${category.name}”?${detail}`)) return
    void run(() => deleteCategory(category.id))
  }

  return (
    <form className="form" onSubmit={handleSubmit}>
      <label className="field">
        <span className="field__label">Nome</span>
        <input
          className="input"
          value={name}
          onChange={(e) => {
            setName(e.target.value)
            setError(undefined)
          }}
          autoCapitalize="sentences"
          autoFocus={!category}
        />
      </label>

      <fieldset className="field swatches-field">
        <legend className="field__label">Cor</legend>
        <div className="swatches" role="radiogroup">
          {CATEGORY_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              role="radio"
              aria-checked={c === color}
              aria-label={`Cor ${c}`}
              className={`swatch${c === color ? ' swatch--on' : ''}`}
              style={{ background: c }}
              onClick={() => setColor(c)}
            />
          ))}
        </div>
      </fieldset>

      {error && (
        <p className="form__error" role="alert">
          {error}
        </p>
      )}

      <div className="form__actions">
        {category && !category.locked && (
          <>
            <button type="button" className="btn btn--danger" onClick={handleDelete}>
              Excluir
            </button>
            <span className="spacer" />
          </>
        )}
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
