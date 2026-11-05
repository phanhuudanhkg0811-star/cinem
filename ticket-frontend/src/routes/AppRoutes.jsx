import { Routes, Route } from 'react-router-dom'
import { HomePage } from '../pages/customer/HomePage'
import { SeatSelectionPage } from '../pages/customer/SeatSelectionPage'
import { LoginPage } from '../pages/auth/LoginPage'
import { RegisterPage } from '../pages/auth/RegisterPage'
import { ForgotPasswordPage } from '../pages/auth/ForgotPasswordPage'

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/booking/:showtimeId" element={<SeatSelectionPage />} />
      <Route path="/auth/login" element={<LoginPage />} />
      <Route path="/auth/register" element={<RegisterPage />} />
      <Route path="/auth/forgot-password" element={<ForgotPasswordPage />} />
      {/* Fallback route */}
      <Route path="*" element={<HomePage />} />
    </Routes>
  )
}
