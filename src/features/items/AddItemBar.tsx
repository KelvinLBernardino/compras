import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useRef, useState } from 'react'
import { addItem } from '../../db/items'
import { searchSuggestions } from '../../db/suggestions'
import type { Suggestion } from '../../db/types'

interface Feedback {
  text: string
  kind: 'ok' | 'info'
}

/**
 * Campo sempre visível para adicionar itens rapidamente (mantém o teclado aberto).
 * Com o campo em foco, mostra sugestões do histórico; um toque adiciona.
 */
export function AddItemBar({ listId, autoFocus = false }: { listId: number; autoFocus?: boolean }) {
  const [name, setName] = useState('')
  const [focused, setFocused] = useState(false)
  const [feedback, setFeedback] = useState<Feedback>()
  const inputRef = useRef<HTMLInputElement>(null)
  const blurTimer = useRef<ReturnType<typeof setTimeout>>(undefined)

  useEffect(() => () => clearTimeout(blurTimer.current), [])

  const suggestions = useLiveQuery(
    () => (focused ? searchSuggestions(listId, name, 8) : []),
    [listId, name, focused],
  )

  useEffect(() => {
    if (!feedback) return
    const t = setTimeout(() => setFeedback(undefined), 2500)
    return () => clearTimeout(t)
  }, [feedback])

  async function add(value: string, categoryId?: number) {
    // Limpa antes de salvar, para não apagar o que for digitado enquanto salva.
    setName('')
    inputRef.current?.focus()
    const result = await addItem(listId, { name: value, categoryId })
    setFeedback(
      result.status === 'added'
        ? { text: `“${value}” adicionado`, kind: 'ok' }
        : { text: `“${value}” já está na lista`, kind: 'info' },
    )
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const value = name.trim()
    if (value) void add(value)
  }

  function handlePick(s: Suggestion) {
    void add(s.name, s.categoryId)
  }

  return (
    <form className="addbar" onSubmit={handleSubmit}>
      <div className="addbar__row">
        <input
          ref={inputRef}
          autoFocus={autoFocus}
          className="input"
          placeholder="Adicionar item…"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onFocus={() => {
            clearTimeout(blurTimer.current)
            setFocused(true)
          }}
          // Atraso: se o toque num chip tirar o foco, o clique ainda é registrado.
          onBlur={() => {
            blurTimer.current = setTimeout(() => setFocused(false), 200)
          }}
          autoCapitalize="sentences"
          autoComplete="off"
          enterKeyHint="enter"
          aria-label="Nome do item"
        />
        <button type="submit" className="btn btn--primary addbar__btn" disabled={!name.trim()} aria-label="Adicionar">
          +
        </button>
      </div>

      {focused && !!suggestions?.length && (
        <ul className="chips" aria-label="Sugestões">
          {suggestions.map((s) => (
            <li key={s.id}>
              <button
                type="button"
                className="chip"
                // Evita que o campo perca o foco (e o teclado feche) ao tocar.
                onPointerDown={(e) => e.preventDefault()}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => handlePick(s)}
              >
                {s.name}
              </button>
            </li>
          ))}
        </ul>
      )}

      {feedback && <p className={`addbar__feedback addbar__feedback--${feedback.kind}`}>{feedback.text}</p>}
    </form>
  )
}
