import { Suspense, lazy } from 'react'
import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { HomePage } from '../pages/customer/HomePage'
import { SeatSelectionPage } from '../pages/customer/SeatSelectionPage'
import { FnbSelectionPage } from '../pages/customer/FnbSelectionPage'
import { MoviesPage } from '../pages/customer/MoviesPage'
import { MovieDetailPage } from '../pages/customer/MovieDetailPage'
import { BookingHistoryPage } from '../pages/customer/BookingHistoryPage'
import { MemberProfilePage } from '../pages/customer/MemberProfilePage'
import { AdminRoute } from './AdminRoute'
import { CustomerRoute } from './CustomerRoute'
import { StaffRoute } from './StaffRoute'
import { ScrollToTop } from './ScrollToTop'
import { AdminLayout } from '../components/admin/AdminLayout'
import { AdminLoginPage } from '../pages/admin/AdminLoginPage'
import { AdminDashboardPage } from '../pages/admin/AdminDashboardPage'
import { AdminMoviesPage } from '../pages/admin/AdminMoviesPage'
import { AdminGenresPage } from '../pages/admin/AdminGenresPage'
import { AdminRoomsPage } from '../pages/admin/AdminRoomsPage'
import { AdminShowtimesPage } from '../pages/admin/AdminShowtimesPage'
import { AdminPricingRulesPage } from '../pages/admin/AdminPricingRulesPage'
import { AdminPromotionsPage } from '../pages/admin/AdminPromotionsPage'
import { AdminLandingPage } from '../pages/admin/AdminLandingPage'
import { AdminUsersPage } from '../pages/admin/AdminUsersPage'
import { LoginPage } from '../pages/auth/LoginPage'
import { RegisterPage } from '../pages/auth/RegisterPage'
import { ForgotPasswordPage } from '../pages/auth/ForgotPasswordPage'
import PaymentCallbackPage from '../pages/customer/PaymentCallbackPage'
import MockPaymentPage from '../pages/customer/MockPaymentPage'
import { CinemBotWidget } from '../components/bot/CinemBotWidget'

// The QR scanner bundle is only needed at the gate, so keep it out of the customer bundle.
const StaffCheckinPage = lazy(() =>
  import('../pages/staff/StaffCheckinPage').then((m) => ({ default: m.StaffCheckinPage }))
)

const StaffFnbPage = lazy(() =>
  import('../pages/staff/StaffFnbPage').then((m) => ({ default: m.StaffFnbPage }))
)

const HIDDEN_BOT_PREFIXES = ['/admin', '/staff', '/auth', '/payment', '/booking']

export function AppRoutes() {
  const { pathname } = useLocation()
  const showCinemBot = !HIDDEN_BOT_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(prefix + '/'))

  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/booking/:showtimeId" element={<SeatSelectionPage />} />
        <Route path="/booking/:showtimeId/fnb" element={<FnbSelectionPage />} />
        <Route path="/movies" element={<MoviesPage />} />
        <Route path="/movies/:id" element={<MovieDetailPage />} />
        <Route path="/my-tickets" element={<BookingHistoryPage />} />
        <Route path="/bookings" element={<Navigate to="/my-tickets" replace />} />
        <Route element={<CustomerRoute />}>
          <Route path="/member" element={<MemberProfilePage />} />
        </Route>
        <Route path="/profile" element={<Navigate to="/member" replace />} />
        <Route path="/auth/login" element={<LoginPage />} />
        <Route path="/auth/register" element={<RegisterPage />} />
        <Route path="/auth/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/payment/callback" element={<PaymentCallbackPage />} />
        <Route path="/payment/mock-checkout" element={<MockPaymentPage />} />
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
            <Route path="promotions" element={<AdminPromotionsPage />} />
            <Route path="landing" element={<AdminLandingPage />} />
            <Route path="users" element={<AdminUsersPage />} />
          </Route>
        </Route>
        <Route path="/staff" element={<StaffRoute />}>
          <Route index element={<Navigate to="checkin" replace />} />
          <Route
            path="checkin"
            element={
              <Suspense fallback={<div className="staff-gate-loading">Đang tải trạm soát vé...</div>}>
                <StaffCheckinPage />
              </Suspense>
            }
          />
          <Route
            path="fnb"
            element={
              <Suspense fallback={<div className="staff-gate-loading">Đang tải trạm giao bắp nước...</div>}>
                <StaffFnbPage />
              </Suspense>
            }
          />
        </Route>
        {/* Fallback route */}
        <Route path="*" element={<HomePage />} />
      </Routes>
      {showCinemBot && <CinemBotWidget />}
    </>
  )
}
