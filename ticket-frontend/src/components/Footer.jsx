import { Film, ShieldCheck, Clock, CreditCard, Heart } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="border-t border-white/10 bg-slate-950/90 text-slate-400 text-sm mt-20">
      {/* Top features banner */}
      <div className="border-b border-white/5 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-2 md:grid-cols-4 gap-6 text-center md:text-left">
          <div className="flex items-center justify-center md:justify-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-500/10 flex items-center justify-center text-rose-500">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-semibold text-white">Giữ Ghế Realtime</h4>
              <p className="text-xs text-slate-400">Redis lock 5 phút chống trùng vé</p>
            </div>
          </div>

          <div className="flex items-center justify-center md:justify-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-500">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-semibold text-white">Vé Điện Tử QR Code</h4>
              <p className="text-xs text-slate-400">Check-in vào rạp chỉ 1 giây</p>
            </div>
          </div>

          <div className="flex items-center justify-center md:justify-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-500">
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-semibold text-white">Thanh Toán Đa Dạng</h4>
              <p className="text-xs text-slate-400">VNPAY, MoMo, Thẻ quốc tế</p>
            </div>
          </div>

          <div className="flex items-center justify-center md:justify-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-500/10 flex items-center justify-center text-purple-400">
              <Film className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-semibold text-white">Công Nghệ IMAX</h4>
              <p className="text-xs text-slate-400">Âm thanh Dolby Atmos sống động</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main footer links */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
        <div>
          <div className="flex items-center gap-2 mb-4">
            <div className="w-8 h-8 rounded-lg bg-rose-600 flex items-center justify-center text-white">
              <Film className="w-4 h-4" />
            </div>
            <span className="text-lg font-bold text-white tracking-wider">CINEM</span>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed mb-4">
            Dự án hệ thống đặt vé xem phim trực tuyến hiện đại, ứng dụng kiến trúc Hybrid RUP + Scrum, tích hợp Google Gemini AI và Redis Seat-Locking.
          </p>
          <div className="text-xs text-slate-400">
            <span className="font-medium text-slate-300">Đồ án môn học:</span> Công nghệ Phần mềm (Group 01)
          </div>
        </div>

        <div>
          <h4 className="font-semibold text-white text-sm uppercase tracking-wider mb-4">Quy Định & Điều Khoản</h4>
          <ul className="space-y-2 text-xs">
            <li><a href="#rules" className="hover:text-rose-400 transition-colors">Điều khoản sử dụng</a></li>
            <li><a href="#privacy" className="hover:text-rose-400 transition-colors">Chính sách bảo mật thông tin</a></li>
            <li><a href="#refund" className="hover:text-rose-400 transition-colors">Chính sách đổi trả vé & hoàn tiền</a></li>
            <li><a href="#fnb" className="hover:text-rose-400 transition-colors">Quy định về đồ ăn bắp nước ngoài rạp</a></li>
          </ul>
        </div>

        <div>
          <h4 className="font-semibold text-white text-sm uppercase tracking-wider mb-4">Cụm Rạp & Trải Nghiệm</h4>
          <ul className="space-y-2 text-xs">
            <li><a href="#cinema-1" className="hover:text-rose-400 transition-colors">CINEM Landmark 81 (IMAX Laser)</a></li>
            <li><a href="#cinema-2" className="hover:text-rose-400 transition-colors">CINEM Nguyễn Huệ (Dolby Atmos)</a></li>
            <li><a href="#cinema-3" className="hover:text-rose-400 transition-colors">CINEM Thảo Điền (Gold Class)</a></li>
            <li><a href="#pricing" className="hover:text-rose-400 transition-colors">Bảng giá vé & Combo học sinh sinh viên</a></li>
          </ul>
        </div>

        <div>
          <h4 className="font-semibold text-white text-sm uppercase tracking-wider mb-4">Hỗ Trợ Khách Hàng</h4>
          <div className="space-y-2 text-xs">
            <p>Hotline CSKH: <span className="text-rose-400 font-bold">1900 6868</span> (8:00 - 22:00)</p>
            <p>Email hỗ trợ: <span className="text-white">cskh@cinem.vn</span></p>
            <p>Địa chỉ văn phòng: Quận 5, TP. Hồ Chí Minh</p>
            <div className="pt-2 flex items-center gap-2">
              <span className="inline-block px-2 py-1 rounded bg-slate-800 text-slate-300 font-mono text-[11px]">
                Spring Boot 4 + React 19
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom copyright */}
      <div className="border-t border-white/5 py-6 text-center text-xs text-slate-400">
        <p>© 2026 CINEM Group 01. All rights reserved. Developed with ❤️ for Software Engineering PA2.</p>
      </div>
    </footer>
  );
}
