import { Routes, Route, Navigate } from 'react-router-dom'
import { HomePage } from '../pages/customer/HomePage'
import { SeatSelectionPage } from '../pages/customer/SeatSelectionPage'
import { FnbSelectionPage } from '../pages/customer/FnbSelectionPage'
import { MoviesPage } from '../pages/customer/MoviesPage'
import { MovieDetailPage } from '../pages/customer/MovieDetailPage'
import { BookingHistoryPage } from '../pages/customer/BookingHistoryPage'
import { MemberProfilePage } from '../pages/customer/MemberProfilePage'
import { AdminRoute } from './AdminRoute'
import { AdminLayout } from '../components/admin/AdminLayout'
import { AdminLoginPage } from '../pages/admin/AdminLoginPage'
import { AdminDashboardPage } from '../pages/admin/AdminDashboardPage'
import { AdminMoviesPage } from '../pages/admin/AdminMoviesPage'
import { AdminGenresPage } from '../pages/admin/AdminGenresPage'
import { AdminRoomsPage } from '../pages/admin/AdminRoomsPage'
import { AdminShowtimesPage } from '../pages/admin/AdminShowtimesPage'
import { AdminPricingRulesPage } from '../pages/admin/AdminPricingRulesPage'
import { AdminUsersPage } from '../pages/admin/AdminUsersPage'
import { LoginPage } from '../pages/auth/LoginPage'
import { RegisterPage } from '../pages/auth/RegisterPage'
import { ForgotPasswordPage } from '../pages/auth/ForgotPasswordPage'

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/booking/:showtimeId" element={<SeatSelectionPage />} />
      <Route path="/booking/:showtimeId/fnb" element={<FnbSelectionPage />} />
      <Route path="/movies" element={<MoviesPage />} />
      <Route path="/movies/:id" element={<MovieDetailPage />} />
      <Route path="/my-tickets" element={<BookingHistoryPage />} />
      <Route path="/bookings" element={<Navigate to="/my-tickets" replace />} />
      <Route path="/member" element={<MemberProfilePage />} />
      <Route path="/profile" element={<Navigate to="/member" replace />} />
      <Route path="/auth/login" element={<LoginPage />} />
      <Route path="/auth/register" element={<RegisterPage />} />
      <Route path="/auth/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/admin/login" element={<AdminLoginPage />} />
      <Route path="/admin" element={<AdminRoute />}>
        <Route element={<AdminLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<AdminDashboardPage />} />
          <Route path="movies" element={<AdminMoviesPage />} />
          <Route path="genres" element={<AdminGenresPage />} />
          <Route path="rooms" element={<AdminRoomsPage />} />
          <Route path="showtimes" element={<AdminShowtimesPage />} />
          <Route path="pricing" element={<AdminPricingRulesPage />} />
          <Route path="users" element={<AdminUsersPage />} />
        </Route>
      </Route>
      {/* Fallback route */}
      <Route path="*" element={<HomePage />} />
    </Routes>
  )
}
