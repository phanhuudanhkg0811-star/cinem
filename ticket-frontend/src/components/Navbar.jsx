import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Film, User, Menu, X, Ticket, MapPin, ChevronDown, Tv, Popcorn, QrCode, Settings, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();
  const { currentUser, logout } = useAuth();

  const navLinks = [
    { name: 'Phim', path: '/#movies' },
    { name: 'Lịch Chiếu', path: '/#showtimes' },
    { name: 'Rạp / Giá Vé', path: '/#cinemas' },
    { name: 'Khuyến Mãi', path: '/#promotions' },
    { name: 'Góc Điện Ảnh', path: '/#blog' },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-gray-200/90 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          {/* Logo CINEM: CIN xanh Galaxy, EM cam Galaxy */}
          <Link to="/" className="flex items-center gap-3 group shrink-0">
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
          <nav className="hidden xl:flex items-center gap-7">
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
          <div className="hidden sm:flex items-center gap-2.5">
            {/* Sảnh Rạp TV (Ambient Signage) */}
            <Link
              to="/lobby"
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold text-gray-700 hover:text-[#034ea2] hover:bg-blue-50 border border-gray-200 transition-colors"
              title="Chế độ màn hình TV sảnh rạp chiếu phim (Ambient Signage)"
            >
              <Tv className="w-3.5 h-3.5 text-[#034ea2]" />
              <span className="hidden lg:inline">Sảnh Rạp TV</span>
            </Link>

            {/* Các nút truy cập nhanh phân quyền theo vai trò (SDP RBAC) */}
            {currentUser.role === 'STAFF_CHECKIN' && (
              <Link
                to="/staff/check-in"
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold bg-[#034ea2] text-white shadow-xs hover:bg-blue-700 transition-all"
              >
                <QrCode className="w-3.5 h-3.5" />
                <span>Máy Soát Vé Cửa Rạp</span>
              </Link>
            )}

            {currentUser.role === 'STAFF_POS' && (
              <Link
                to="/staff/pos"
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold bg-[#f26b38] text-white shadow-xs hover:bg-[#d9531e] transition-all"
              >
                <Popcorn className="w-3.5 h-3.5" />
                <span>Quầy Bán Vé POS</span>
              </Link>
            )}

            {currentUser.role === 'ADMIN' && (
              <Link
                to="/admin"
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold bg-purple-600 text-white shadow-xs hover:bg-purple-700 transition-all"
              >
                <Settings className="w-3.5 h-3.5" />
                <span>Phòng Điều Hành Rạp</span>
              </Link>
            )}

            {/* Vé Của Tôi Button (Luôn có cho khách và thành viên) */}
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

            {/* User Profile Pill với Avatar & Role */}
            <Link
              to="/login"
              className="flex items-center gap-2 p-1.5 pr-3 rounded-full bg-gray-50 border border-gray-200 hover:border-gray-300 transition-colors"
              title={`Đang đăng nhập với tư cách: ${currentUser.name} (${currentUser.role})`}
            >
              <img
                src={currentUser.avatar}
                alt={currentUser.name}
                className="w-7 h-7 rounded-full object-cover shrink-0 border border-gray-300"
              />
              <div className="flex flex-col text-left">
                <span className="text-[11px] font-bold text-gray-900 leading-tight truncate max-w-[100px]">
                  {currentUser.name}
                </span>
                <span className="text-[9px] font-black uppercase text-[#034ea2] font-mono leading-none">
                  {currentUser.role}
                </span>
              </div>
            </Link>
          </div>

          {/* Mobile hamburger menu */}
          <div className="xl:hidden flex items-center gap-2">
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
        <div className="xl:hidden bg-white border-t border-gray-200 px-4 pt-3 pb-6 space-y-3">
          <div className="space-y-1">
            {navLinks.map((link) => (
              <Link
                key={link.name}
                to={link.path}
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-2 rounded-lg text-sm font-bold text-gray-800 hover:bg-gray-50 hover:text-[#f26b38]"
              >
                {link.name}
              </Link>
            ))}
          </div>

          <div className="pt-2 border-t border-gray-100 space-y-2">
            <Link
              to="/lobby"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-bold text-[#034ea2] bg-blue-50"
            >
              <Tv className="w-4 h-4" />
              <span>Chế Độ Màn Hình Sảnh TV (Signage)</span>
            </Link>

            {currentUser.role === 'STAFF_CHECKIN' && (
              <Link
                to="/staff/check-in"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-bold text-white bg-[#034ea2]"
              >
                <QrCode className="w-4 h-4" />
                <span>Máy Soát Vé Cửa Rạp</span>
              </Link>
            )}

            {currentUser.role === 'STAFF_POS' && (
              <Link
                to="/staff/pos"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-bold text-white bg-[#f26b38]"
              >
                <Popcorn className="w-4 h-4" />
                <span>Quầy Bán Vé & Bắp Nước POS</span>
              </Link>
            )}

            {currentUser.role === 'ADMIN' && (
              <Link
                to="/admin"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-bold text-white bg-purple-600"
              >
                <Settings className="w-4 h-4" />
                <span>Phòng Điều Hành Cụm Rạp</span>
              </Link>
            )}

            <Link
              to="/login"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-bold text-gray-700 hover:bg-gray-100"
            >
              <User className="w-4 h-4" />
              <span>Đăng Nhập / Đổi Vai Trò ({currentUser.name})</span>
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
