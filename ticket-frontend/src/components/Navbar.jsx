import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Film, Search, User, Sparkles, Menu, X, Ticket } from 'lucide-react';

export default function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();

  const navLinks = [
    { name: 'Trang Chủ', path: '/' },
    { name: 'Vé Của Tôi', path: '/my-tickets' },
    { name: 'Lịch Chiếu', path: '/#showtimes' },
    { name: 'Khám Phá Phim', path: '/#movies' },
    { name: 'Tin Tức & Ưu Đãi', path: '/#promotions' },
  ];

  return (
    <header className="sticky top-0 z-50 glass-panel border-b border-white/10 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-rose-600 to-amber-500 flex items-center justify-center shadow-lg shadow-rose-600/30 group-hover:scale-105 transition-transform">
              <Film className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="text-xl font-bold tracking-wider bg-gradient-to-r from-white via-slate-100 to-slate-400 bg-clip-text text-transparent">
                CINEM
              </span>
              <span className="block text-[10px] text-rose-400 font-medium tracking-widest uppercase -mt-1">
                Booking
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-1">
            {navLinks.map((link) => (
              <Link
                key={link.name}
                to={link.path}
                className={`px-3.5 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-1.5 ${
                  location.pathname === link.path
                    ? 'text-rose-400 bg-rose-500/10 font-bold'
                    : 'text-slate-300 hover:text-white hover:bg-white/5'
                }`}
              >
                {link.name === 'Vé Của Tôi' && <Ticket className="w-4 h-4 text-rose-500" />}
                <span>{link.name}</span>
              </Link>
            ))}
          </nav>

          {/* Right Action Buttons */}
          <div className="hidden sm:flex items-center gap-3">
            <Link
              to="/my-tickets"
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                location.pathname === '/my-tickets'
                  ? 'bg-rose-600 text-white border-rose-500 shadow-md shadow-rose-600/30'
                  : 'bg-slate-900/80 text-slate-300 border-white/10 hover:text-white hover:border-white/20'
              }`}
              title="Xem danh sách vé điện tử & mã QR đã đặt"
            >
              <Ticket className="w-3.5 h-3.5 text-rose-400" />
              <span>Ví Vé Của Tôi</span>
            </Link>

            <button
              type="button"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-gradient-to-r from-purple-500/20 to-rose-500/20 border border-purple-500/30 text-purple-300 hover:text-white hover:border-purple-400 transition-colors shadow-sm"
              title="CinemBot AI tư vấn phim"
            >
              <Sparkles className="w-3.5 h-3.5 text-rose-400 animate-pulse" />
              <span>CinemBot AI</span>
            </button>

            <button
              type="button"
              className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold bg-rose-600 text-white hover:bg-rose-500 active:scale-95 transition-all shadow-md shadow-rose-600/30 cursor-pointer"
            >
              <User className="w-4 h-4" />
              <span>Đăng Nhập</span>
            </button>
          </div>

          {/* Mobile menu button */}
          <div className="md:hidden flex items-center">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden glass-panel border-t border-white/10 px-4 pt-3 pb-4 space-y-2">
          {navLinks.map((link) => (
            <Link
              key={link.name}
              to={link.path}
              onClick={() => setMobileMenuOpen(false)}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg text-base font-medium ${
                location.pathname === link.path
                  ? 'text-rose-400 bg-rose-500/10 font-bold'
                  : 'text-slate-300 hover:text-white hover:bg-white/5'
              }`}
            >
              {link.name === 'Vé Của Tôi' && <Ticket className="w-4 h-4 text-rose-500" />}
              <span>{link.name}</span>
            </Link>
          ))}
          <div className="pt-2 border-t border-white/10 flex flex-col gap-2">
            <button
              type="button"
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-rose-600 text-white shadow-md shadow-rose-600/30"
            >
              <User className="w-4 h-4" />
              <span>Đăng Nhập Thành Viên</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
