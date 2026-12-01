import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useState } from 'react'
import { db } from './db/db'
import { formatBytes, getStorageInfo, type StorageInfo } from './lib/storage'

// Tela provisória: mostra o estado do banco até as telas reais (etapa 3).
export default function App() {
  const categories = useLiveQuery(() => db.categories.orderBy('order').toArray())
  const [storage, setStorage] = useState<StorageInfo>()

  useEffect(() => {
    void getStorageInfo().then(setStorage)
  }, [])

  return (
    <main className="app">
      <h1>Compras</h1>
      <p>Banco de dados pronto.</p>

      <h2>Categorias</h2>
      <ul>
        {categories?.map((c) => (
          <li key={c.id} style={{ color: c.color }}>
            {c.name}
            {c.locked && ' (fixa)'}
          </li>
        ))}
      </ul>

      {storage && (
        <p style={{ color: 'var(--color-muted)' }}>
          Armazenamento persistente: {storage.persisted ? 'sim' : 'não'}
          {storage.usageBytes !== undefined && ` · em uso: ${formatBytes(storage.usageBytes)}`}
          {storage.quotaBytes !== undefined && ` · limite: ${formatBytes(storage.quotaBytes)}`}
        </p>
      )}
    </main>
  )
}
