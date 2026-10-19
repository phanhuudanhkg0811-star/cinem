import { useState } from 'react';
import { useAuth, PERSONAS } from '../context/AuthContext';
import { Link, useNavigate } from 'react-router-dom';
import { Film, User, Lock, ArrowRight, ShieldCheck, Sparkles, CheckCircle2 } from 'lucide-react';

export default function LoginPage() {
  const { login, switchPersona, currentUser } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const navigate = useNavigate();

  const handleQuickLogin = (roleKey) => {
    switchPersona(roleKey);
    if (roleKey === 'STAFF_CHECKIN') navigate('/staff/check-in');
    else if (roleKey === 'STAFF_POS') navigate('/staff/pos');
    else if (roleKey === 'ADMIN') navigate('/admin');
    else navigate('/');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    login('CUSTOMER');
    navigate('/');
  };

  return (
    <div className="min-h-screen py-12 px-4 sm:px-6 lg:px-8 bg-[#f8f9fa] flex flex-col justify-center items-center select-none">
      <div className="max-w-md w-full space-y-6">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <Link to="/" className="inline-flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#034ea2] to-[#f26b38] flex items-center justify-center text-white font-bold shadow-md">
              <Film className="w-5 h-5" />
            </div>
            <div className="flex items-baseline tracking-tight font-black text-3xl leading-none">
              <span className="text-[#034ea2]">CIN</span>
              <span className="text-[#f26b38]">EM</span>
            </div>
          </Link>
          <h2 className="text-xl sm:text-2xl font-black text-gray-900 uppercase tracking-tight">
            Đăng Nhập Hệ Thống
          </h2>
          <p className="text-xs text-gray-500">
            Nền tảng đặt vé và điều hành rạp chiếu phim CINEM
          </p>
        </div>

        {/* Form Đăng Nhập Tiêu Chuẩn */}
        <div className="bg-white p-6 sm:p-8 rounded-2xl border border-gray-200 shadow-xl space-y-5">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-black uppercase tracking-wider text-gray-700 mb-1.5">
                Email hoặc Tên tài khoản
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                  <User className="w-4 h-4" />
                </div>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-gray-300 text-xs font-medium focus:outline-none focus:border-[#034ea2] focus:ring-1 focus:ring-[#034ea2] transition-colors"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-black uppercase tracking-wider text-gray-700">
                  Mật khẩu
                </label>
                <a href="#forgot" className="text-[11px] font-bold text-[#f26b38] hover:underline">
                  Quên mật khẩu?
                </a>
              </div>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-gray-300 text-xs font-medium focus:outline-none focus:border-[#034ea2] focus:ring-1 focus:ring-[#034ea2] transition-colors"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 px-4 rounded-xl text-xs font-black bg-gradient-to-r from-[#034ea2] to-[#023b7a] text-white hover:brightness-110 active:scale-95 transition-all shadow-md shadow-blue-900/20 cursor-pointer flex items-center justify-center gap-2 uppercase tracking-wider"
            >
              <span>Đăng Nhập Khách Hàng</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Dải phân cách */}
          <div className="relative flex py-1 items-center">
            <div className="flex-grow border-t border-gray-200" />
            <span className="flex-shrink mx-3 text-[10px] font-mono font-bold text-gray-400 uppercase tracking-widest">
              Hoặc Kiểm Thử Phân Quyền 1-Click
            </span>
            <div className="flex-grow border-t border-gray-200" />
          </div>

          {/* 4 Thẻ Đăng Nhập Nhanh Theo Vai Trò (SDP RBAC Demo) */}
          <div className="space-y-2">
            {Object.entries(PERSONAS).map(([key, p]) => (
              <button
                key={key}
                type="button"
                onClick={() => handleQuickLogin(key)}
                className="w-full p-2.5 rounded-xl bg-gray-50 hover:bg-gray-100 border border-gray-200 text-left transition-colors flex items-center justify-between group cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <img
                    src={p.avatar}
                    alt={p.name}
                    className="w-8 h-8 rounded-full object-cover shrink-0 border border-gray-300"
                  />
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-black text-gray-900 group-hover:text-[#034ea2] transition-colors">
                        {p.name}
                      </span>
                      <span className={`px-1.5 py-0.2 rounded text-[9px] font-black uppercase ${p.badgeColor}`}>
                        {p.role}
                      </span>
                    </div>
                    <span className="text-[10px] text-gray-500">
                      {p.title}
                    </span>
                  </div>
                </div>

                <div className="text-gray-400 group-hover:text-[#034ea2] transition-colors">
                  <ArrowRight className="w-4 h-4" />
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Footer ghi chú đồ án */}
        <div className="text-center text-[11px] text-gray-500 space-y-1">
          <p>Dự án môn học phát triển phần mềm • CINEM RBAC Demo</p>
          <Link to="/" className="text-[#034ea2] font-bold hover:underline">
            &larr; Về Trang Chủ Khám Phá Phim
          </Link>
        </div>
      </div>
    </div>
  );
}
