import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import HomePage from './pages/HomePage';
import MovieDetailPage from './pages/MovieDetailPage';
import SeatSelectionPage from './pages/SeatSelectionPage';
import MyTicketsPage from './pages/MyTicketsPage';
import LobbyAmbientPage from './pages/LobbyAmbientPage';
import CinemBotWidget from './components/ai/CinemBotWidget';

// Scroll to top on navigation
function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}

// Layout wrapper để ẩn Navbar/Footer khi ở route /lobby
function AppLayout() {
  const { pathname } = useLocation();
  const isLobby = pathname === '/lobby';

  if (isLobby) {
    return (
      <Routes>
        <Route path="/lobby" element={<LobbyAmbientPage />} />
      </Routes>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-[#fdfdfd] text-[#333333] selection:bg-[#f26b38] selection:text-white">
      <Navbar />
      <main className="flex-grow">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/movies/:id" element={<MovieDetailPage />} />
          <Route path="/booking/:showtimeId" element={<SeatSelectionPage />} />
          <Route path="/my-tickets" element={<MyTicketsPage />} />
          {/* Fallback route */}
          <Route path="*" element={<HomePage />} />
        </Routes>
      </main>
      <CinemBotWidget />
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <Router>
      <ScrollToTop />
      <AppLayout />
    </Router>
  );
}
