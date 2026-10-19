import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import HomePage from './pages/HomePage';
import MovieDetailPage from './pages/MovieDetailPage';
import SeatSelectionPage from './pages/SeatSelectionPage';
import MyTicketsPage from './pages/MyTicketsPage';
import LobbyAmbientPage from './pages/LobbyAmbientPage';
import LoginPage from './pages/LoginPage';
import StaffCheckInPage from './pages/staff/StaffCheckInPage';
import StaffPosPage from './pages/staff/StaffPosPage';
import CustomerDisplayPage from './pages/staff/CustomerDisplayPage';
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import CinemBotWidget from './components/ai/CinemBotWidget';
import RoleSwitcher from './components/auth/RoleSwitcher';
import ProtectedRoute from './components/auth/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';

// Scroll to top on navigation
function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}

// Layout wrapper để ẩn Navbar/Footer khi ở route /lobby hoặc /customer-display
function AppLayout() {
  const { pathname } = useLocation();
  const isLobby = pathname === '/lobby';
  const isCustomerDisplay = pathname === '/customer-display';

  if (isLobby || isCustomerDisplay) {
    return (
      <Routes>
        <Route path="/lobby" element={<LobbyAmbientPage />} />
        <Route path="/customer-display" element={<CustomerDisplayPage />} />
      </Routes>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-[#fdfdfd] text-[#333333] selection:bg-[#f26b38] selection:text-white">
      <Navbar />
      <main className="flex-grow">
        <Routes>
          {/* Customer Routes */}
          <Route path="/" element={<HomePage />} />
          <Route path="/movies/:id" element={<MovieDetailPage />} />
          <Route path="/booking/:showtimeId" element={<SeatSelectionPage />} />
          <Route path="/my-tickets" element={<MyTicketsPage />} />
          <Route path="/login" element={<LoginPage />} />

          {/* Staff Gate QR Check-in Route (Task 4.4 SDP) */}
          <Route
            path="/staff/check-in"
            element={
              <ProtectedRoute allowedRoles={['STAFF_CHECKIN', 'ADMIN']}>
                <StaffCheckInPage />
              </ProtectedRoute>
            }
          />

          {/* Staff F&B & Box Office POS Route (Task 4.3 SDP) */}
          <Route
            path="/staff/pos"
            element={
              <ProtectedRoute allowedRoles={['STAFF_POS', 'ADMIN']}>
                <StaffPosPage />
              </ProtectedRoute>
            }
          />

          {/* Admin Cinema Control Room Route (Task 4.2 SDP) */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <AdminDashboardPage />
              </ProtectedRoute>
            }
          />

          {/* Fallback route */}
          <Route path="*" element={<HomePage />} />
        </Routes>
      </main>
      <CinemBotWidget />
      <RoleSwitcher />
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <ScrollToTop />
        <AppLayout />
      </Router>
    </AuthProvider>
  );
}
