import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Film, User, Menu, X, Ticket, HelpCircle } from 'lucide-react';

export default function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();

  const navLinks = [
    { name: 'Trang Chủ', path: '/' },
    { name: 'Vé Của Tôi', path: '/my-tickets' },
    { name: 'Lịch Chiếu', path: '/#showtimes' },
    { name: 'Phim Đang Chiếu', path: '/#movies' },
    { name: 'Ưu Đãi', path: '/#promotions' },
  ];

  return (
    <header className="sticky top-0 z-50 bg-[#0e1015]/90 border-b border-white/[0.07] backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="w-8 h-8 rounded-lg bg-red-600 flex items-center justify-center text-white shadow-md shadow-red-950">
              <Film className="w-4 h-4" />
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-xl font-black tracking-tight text-white">
                CINEM
              </span>
              <span className="text-[10px] text-red-500 font-bold tracking-widest uppercase">
                CINEMAS
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-1">
            {navLinks.map((link) => {
              const isActive = location.pathname === link.path;
              return (
                <Link
                  key={link.name}
                  to={link.path}
                  className={`px-3 py-1.5 text-xs font-semibold transition-colors rounded-md ${
                    isActive
                      ? 'text-white bg-white/[0.08]'
                      : 'text-zinc-400 hover:text-white hover:bg-white/[0.04]'
                  }`}
                >
                  {link.name}
                </Link>
              );
            })}
          </nav>

          {/* Right Action Buttons */}
          <div className="hidden sm:flex items-center gap-2.5">
            <Link
              to="/my-tickets"
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                location.pathname === '/my-tickets'
                  ? 'bg-red-600 text-white border-red-500'
                  : 'bg-[#151720] text-zinc-300 border-white/[0.08] hover:border-zinc-600 hover:text-white'
              }`}
            >
              <Ticket className="w-3.5 h-3.5 text-red-500" />
              <span>Vé Của Tôi</span>
            </Link>

            <button
              type="button"
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-red-600 hover:bg-red-500 active:bg-red-700 text-white transition-colors cursor-pointer"
            >
              <User className="w-3.5 h-3.5" />
              <span>Đăng Nhập</span>
            </button>
          </div>

          {/* Mobile menu button */}
          <div className="md:hidden flex items-center">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-white/5"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-[#12141a] border-t border-white/[0.08] px-4 pt-3 pb-4 space-y-1">
          {navLinks.map((link) => (
            <Link
              key={link.name}
              to={link.path}
              onClick={() => setMobileMenuOpen(false)}
              className={`block px-3 py-2 rounded-lg text-sm font-medium ${
                location.pathname === link.path
                  ? 'text-white bg-white/[0.08] font-bold'
                  : 'text-zinc-400 hover:text-white hover:bg-white/[0.04]'
              }`}
            >
              {link.name}
            </Link>
          ))}
          <div className="pt-2 border-t border-white/[0.06] flex flex-col gap-2">
            <button
              type="button"
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold bg-red-600 text-white"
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
