import { Navigate, Route, Routes } from 'react-router-dom'
import { ListPage } from './features/items/ListPage'
import { ArchivedPage } from './features/lists/ArchivedPage'
import { HomePage } from './features/lists/HomePage'
import { StartRedirect } from './features/lists/StartRedirect'
import { SettingsPage } from './features/settings/SettingsPage'
import { ShoppingPage } from './features/shopping/ShoppingPage'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<StartRedirect />} />
      <Route path="/listas" element={<HomePage />} />
      <Route path="/arquivadas" element={<ArchivedPage />} />
      <Route path="/lista/:id" element={<ListPage />} />
      <Route path="/lista/:id/compras" element={<ShoppingPage />} />
      <Route path="/config" element={<SettingsPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
