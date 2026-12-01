import { Navigate, Route, Routes } from 'react-router-dom'
import { ListPage } from './features/items/ListPage'
import { HomePage } from './features/lists/HomePage'
import { StartRedirect } from './features/lists/StartRedirect'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<StartRedirect />} />
      <Route path="/listas" element={<HomePage />} />
      <Route path="/lista/:id" element={<ListPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
