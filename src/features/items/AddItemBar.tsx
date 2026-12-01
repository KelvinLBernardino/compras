import { useEffect, useRef, useState } from 'react'
import { addItem } from '../../db/items'

interface Feedback {
  text: string
  kind: 'ok' | 'info'
}

/** Campo sempre visível para adicionar itens rapidamente (mantém o teclado aberto). */
export function AddItemBar({ listId }: { listId: number }) {
  const [name, setName] = useState('')
  const [feedback, setFeedback] = useState<Feedback>()
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!feedback) return
    const t = setTimeout(() => setFeedback(undefined), 2500)
    return () => clearTimeout(t)
  }, [feedback])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const value = name.trim()
    if (!value) return
    // Limpa antes de salvar, para não apagar o que for digitado enquanto salva.
    setName('')
    inputRef.current?.focus()
    const result = await addItem(listId, { name: value })
    setFeedback(
      result.status === 'added'
        ? { text: `“${value}” adicionado`, kind: 'ok' }
        : { text: `“${value}” já está na lista`, kind: 'info' },
    )
  }

  return (
    <form className="addbar" onSubmit={handleSubmit}>
      <div className="addbar__row">
        <input
          ref={inputRef}
          className="input"
          placeholder="Adicionar item…"
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoCapitalize="sentences"
          autoComplete="off"
          enterKeyHint="enter"
          aria-label="Nome do item"
        />
        <button type="submit" className="btn btn--primary addbar__btn" disabled={!name.trim()} aria-label="Adicionar">
          +
        </button>
      </div>
      {feedback && <p className={`addbar__feedback addbar__feedback--${feedback.kind}`}>{feedback.text}</p>}
    </form>
  )
}
