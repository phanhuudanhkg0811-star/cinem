import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Film, User, Menu, X, Ticket, MapPin, ChevronDown, Tv } from 'lucide-react';

export default function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();

  const navLinks = [
    { name: 'Phim', path: '/#movies' },
    { name: 'Lịch Chiếu', path: '/#showtimes' },
    { name: 'Rạp / Giá Vé', path: '/#cinemas' },
    { name: 'Khuyến Mãi', path: '/#promotions' },
    { name: 'Góc Điện Ảnh', path: '/#blog' },
  ];

  return (
    <header className="sticky top-0 z-50 bg-white border-b border-gray-200/90 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          {/* Logo CINEM: CIN màu xanh Galaxy, EM màu cam Galaxy */}
          <Link to="/" className="flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#034ea2] to-[#f26b38] flex items-center justify-center text-white shadow-md shadow-blue-900/20 group-hover:scale-105 transition-transform">
              <Film className="w-5 h-5" />
            </div>
            <div className="flex flex-col">
              <div className="flex items-baseline tracking-tight font-black text-2xl sm:text-3xl leading-none">
                <span className="text-[#034ea2]">CIN</span>
                <span className="text-[#f26b38]">EM</span>
              </div>
              <span className="text-[10px] text-gray-500 font-extrabold tracking-widest uppercase mt-0.5">
                CINEMAS • VÉ PHIM ONLINE
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-7">
            {navLinks.map((link) => {
              const isActive = location.pathname === link.path;
              return (
                <Link
                  key={link.name}
                  to={link.path}
                  className={`text-sm font-extrabold transition-colors py-2 tracking-tight ${
                    isActive
                      ? 'text-[#f26b38] border-b-2 border-[#f26b38]'
                      : 'text-gray-700 hover:text-[#f26b38]'
                  }`}
                >
                  {link.name}
                </Link>
              );
            })}
          </nav>

          {/* Right Action Bar */}
          <div className="hidden sm:flex items-center gap-3">
            {/* Location selector */}
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-gray-700 hover:text-[#f26b38] cursor-pointer transition-colors bg-gray-50 border border-gray-200">
              <MapPin className="w-3.5 h-3.5 text-[#f26b38]" />
              <span>TP. Hồ Chí Minh</span>
              <ChevronDown className="w-3 h-3 text-gray-400" />
            </div>

            {/* Lobby Ambient TV Mode (Idea 4.3) */}
            <Link
              to="/lobby"
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold text-gray-700 hover:text-[#034ea2] hover:bg-blue-50 border border-gray-200 transition-colors"
              title="Chế độ màn hình TV sảnh rạp chiếu phim (Ambient Signage)"
            >
              <Tv className="w-3.5 h-3.5 text-[#034ea2]" />
              <span>Sảnh Rạp TV</span>
            </Link>

            {/* My Tickets Button */}
            <Link
              to="/my-tickets"
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-extrabold transition-all border ${
                location.pathname === '/my-tickets'
                  ? 'bg-[#f26b38] text-white border-[#f26b38] shadow-sm'
                  : 'bg-orange-50/80 text-[#f26b38] border-orange-200 hover:bg-[#f26b38] hover:text-white'
              }`}
            >
              <Ticket className="w-4 h-4" />
              <span>Vé Của Tôi</span>
            </Link>

            {/* Login Button */}
            <button
              type="button"
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold text-gray-700 hover:text-[#034ea2] hover:bg-gray-100 transition-colors cursor-pointer"
            >
              <User className="w-4 h-4 text-gray-500" />
              <span>Đăng Nhập</span>
            </button>
          </div>

          {/* Mobile hamburger menu */}
          <div className="lg:hidden flex items-center gap-2">
            <Link
              to="/my-tickets"
              className="p-2 text-[#f26b38] hover:bg-orange-50 rounded-lg"
              title="Vé của tôi"
            >
              <Ticket className="w-5 h-5" />
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-lg text-gray-600 hover:text-black hover:bg-gray-100"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-white border-t border-gray-200 px-4 pt-3 pb-5 space-y-2 shadow-lg">
          <div className="flex items-center gap-2 px-3 py-2 text-xs font-bold text-gray-600 bg-gray-50 rounded-lg">
            <MapPin className="w-4 h-4 text-[#f26b38]" />
            <span>Khu vực: TP. Hồ Chí Minh</span>
          </div>

          {navLinks.map((link) => (
            <Link
              key={link.name}
              to={link.path}
              onClick={() => setMobileMenuOpen(false)}
              className={`block px-3 py-2.5 rounded-lg text-sm font-bold ${
                location.pathname === link.path
                  ? 'text-[#f26b38] bg-orange-50 font-bold'
                  : 'text-gray-700 hover:text-[#f26b38] hover:bg-gray-50'
              }`}
            >
              {link.name}
            </Link>
          ))}

          <div className="pt-3 border-t border-gray-100 flex flex-col gap-2">
            <Link
              to="/lobby"
              onClick={() => setMobileMenuOpen(false)}
              className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-bold text-gray-700 border border-gray-200 hover:bg-gray-50"
            >
              <Tv className="w-4 h-4 text-[#034ea2]" />
              <span>Màn Hình Sảnh Rạp TV (Lobby)</span>
            </Link>

            <Link
              to="/my-tickets"
              onClick={() => setMobileMenuOpen(false)}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-bold bg-[#f26b38] text-white"
            >
              <Ticket className="w-4 h-4" />
              <span>Xem Vé Đã Mua & Mã QR</span>
            </Link>

            <button
              type="button"
              className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-bold text-gray-700 border border-gray-200 hover:bg-gray-50"
            >
              <User className="w-4 h-4" />
              <span>Đăng Nhập / Đăng Ký Thành Viên</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
