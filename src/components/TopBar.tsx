import type { ReactNode } from 'react'

interface TopBarProps {
  title: string
  onBack?: () => void
  actions?: ReactNode
  children?: ReactNode
}

/** Cabeçalho fixo no topo; `children` aparece logo abaixo (ex.: barra de adicionar). */
export function TopBar({ title, onBack, actions, children }: TopBarProps) {
  return (
    <header className="topbar">
      <div className="topbar__row">
        {onBack && (
          <button className="icon-btn" onClick={onBack} aria-label="Voltar">
            ←
          </button>
        )}
        <h1 className="topbar__title">{title}</h1>
        {actions}
      </div>
      {children}
    </header>
  )
}
