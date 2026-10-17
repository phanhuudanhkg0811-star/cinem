import { Film, ShieldCheck, Clock, CreditCard } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="border-t border-white/[0.08] bg-[#0c0d12] text-zinc-400 text-sm mt-20">
      {/* Top features banner */}
      <div className="border-b border-white/[0.05] py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-2 md:grid-cols-4 gap-6 text-center md:text-left">
          <div className="flex items-center justify-center md:justify-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#181a24] flex items-center justify-center text-red-500">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-semibold text-white text-xs sm:text-sm">Đặt Vé & Giữ Chỗ</h4>
              <p className="text-[11px] text-zinc-400">Giữ chỗ tức thì, không lo trùng ghế</p>
            </div>
          </div>

          <div className="flex items-center justify-center md:justify-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#181a24] flex items-center justify-center text-amber-500">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-semibold text-white text-xs sm:text-sm">Vé Điện Tử QR</h4>
              <p className="text-[11px] text-zinc-400">Vào thẳng rạp, không cần in vé</p>
            </div>
          </div>

          <div className="flex items-center justify-center md:justify-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#181a24] flex items-center justify-center text-emerald-500">
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-semibold text-white text-xs sm:text-sm">Thanh Toán An Toàn</h4>
              <p className="text-[11px] text-zinc-400">Hỗ trợ VNPAY, MoMo, Thẻ ATM/Visa</p>
            </div>
          </div>

          <div className="flex items-center justify-center md:justify-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#181a24] flex items-center justify-center text-red-500">
              <Film className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-semibold text-white text-xs sm:text-sm">Rạp Chiếu Chuẩn IMAX</h4>
              <p className="text-[11px] text-zinc-400">Âm thanh sống động, hình ảnh sắc nét</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main footer links */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 grid grid-cols-1 md:grid-cols-4 gap-8">
        <div>
          <div className="flex items-center gap-2 mb-3">
            <div className="w-7 h-7 rounded-lg bg-red-600 flex items-center justify-center text-white font-bold text-xs">
              <Film className="w-4 h-4" />
            </div>
            <span className="text-base font-bold text-white tracking-wider">CINEM CINEMAS</span>
          </div>
          <p className="text-xs text-zinc-400 leading-relaxed mb-4">
            Hệ thống rạp chiếu phim hiện đại mang đến trải nghiệm điện ảnh chân thực với công nghệ phòng chiếu tiên tiến hàng đầu.
          </p>
          <div className="text-xs text-zinc-400">
            Dự án Nhóm 01 • Phân hệ Customer Web Booking
          </div>
        </div>

        <div>
          <h4 className="font-bold text-white text-xs uppercase tracking-wider mb-3">Quy Định & Điều Khoản</h4>
          <ul className="space-y-2 text-xs">
            <li><a href="#rules" className="hover:text-red-500 transition-colors">Điều khoản sử dụng</a></li>
            <li><a href="#privacy" className="hover:text-red-500 transition-colors">Chính sách bảo mật</a></li>
            <li><a href="#refund" className="hover:text-red-500 transition-colors">Quy định đổi trả vé</a></li>
            <li><a href="#fnb" className="hover:text-red-500 transition-colors">Chính sách bắp nước tại rạp</a></li>
          </ul>
        </div>

        <div>
          <h4 className="font-bold text-white text-xs uppercase tracking-wider mb-3">Cụm Rạp</h4>
          <ul className="space-y-2 text-xs">
            <li><a href="#cinema-1" className="hover:text-red-500 transition-colors">CINEM Landmark 81 (IMAX Laser)</a></li>
            <li><a href="#cinema-2" className="hover:text-red-500 transition-colors">CINEM Hùng Vương Plaza</a></li>
            <li><a href="#cinema-3" className="hover:text-red-500 transition-colors">CINEM Nguyễn Du</a></li>
            <li><a href="#pricing" className="hover:text-red-500 transition-colors">Bảng giá vé & Ưu đãi thành viên</a></li>
          </ul>
        </div>

        <div>
          <h4 className="font-bold text-white text-xs uppercase tracking-wider mb-3">Chăm Sóc Khách Hàng</h4>
          <div className="space-y-1.5 text-xs">
            <p>Hotline: <span className="text-red-500 font-bold">1900 6868</span> (8:00 - 22:00)</p>
            <p>Email: <span className="text-zinc-300">cskh@cinem.vn</span></p>
            <p>Địa chỉ: TP. Hồ Chí Minh, Việt Nam</p>
          </div>
        </div>
      </div>

      {/* Bottom copyright */}
      <div className="border-t border-white/[0.05] py-5 text-center text-xs text-zinc-400">
        <p>© 2026 CINEM Cinemas Vietnam. All rights reserved.</p>
      </div>
    </footer>
  );
}
