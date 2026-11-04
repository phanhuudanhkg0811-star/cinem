import { Routes, Route } from 'react-router-dom'
import { HomePage } from '../pages/customer/HomePage'

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      {/* Fallback route */}
      <Route path="*" element={<HomePage />} />
    </Routes>
  )
}

