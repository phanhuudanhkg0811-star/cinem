import { Film, Phone, Mail, MapPin, Award, CheckCircle2, ShieldCheck, Clock } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="bg-white text-gray-600 text-sm border-t border-gray-200 mt-20">
      {/* Top Features Bar: Nền sáng xám nhẹ nhàng, đồng bộ giao diện */}
      <div className="bg-[#f8f9fa] border-b border-gray-200 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-2 md:grid-cols-4 gap-6 text-center md:text-left">
          <div className="flex items-center justify-center md:justify-start gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-orange-100 flex items-center justify-center text-[#f26b38] shrink-0">
              <Film className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-extrabold text-gray-900 text-xs sm:text-sm">Trải Nghiệm Điện Ảnh</h4>
              <p className="text-[11px] text-gray-500">Chuẩn âm thanh vòm Dolby 7.1 & IMAX</p>
            </div>
          </div>

          <div className="flex items-center justify-center md:justify-start gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-blue-100 flex items-center justify-center text-[#034ea2] shrink-0">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-extrabold text-gray-900 text-xs sm:text-sm">Đặt Vé Realtime</h4>
              <p className="text-[11px] text-gray-500">Giữ chỗ tức thì 5 phút, không lo trùng ghế</p>
            </div>
          </div>

          <div className="flex items-center justify-center md:justify-start gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-emerald-100 flex items-center justify-center text-emerald-600 shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-extrabold text-gray-900 text-xs sm:text-sm">Vé Điện Tử QR Code</h4>
              <p className="text-[11px] text-gray-500">Vào thẳng phòng chiếu, không cần in vé</p>
            </div>
          </div>

          <div className="flex items-center justify-center md:justify-start gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-purple-100 flex items-center justify-center text-purple-600 shrink-0">
              <Phone className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-extrabold text-gray-900 text-xs sm:text-sm">Tổng Đài CSKH 24/7</h4>
              <p className="text-[11px] text-gray-500">Hotline 1900 6868 luôn sẵn sàng hỗ trợ</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main 4-Column Footer */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
        {/* Col 1: Thương hiệu CINEM */}
        <div className="space-y-3.5">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#034ea2] to-[#f26b38] flex items-center justify-center text-white font-bold shadow-xs">
              <Film className="w-4 h-4" />
            </div>
            <div className="flex items-baseline tracking-tight font-black text-2xl leading-none">
              <span className="text-[#034ea2]">CIN</span>
              <span className="text-[#f26b38]">EM</span>
              <span className="text-xs text-gray-400 font-extrabold tracking-widest ml-1.5 uppercase">
                CINEMAS
              </span>
            </div>
          </Link>

          <p className="text-xs text-gray-500 leading-relaxed">
            Hệ thống rạp chiếu phim hiện đại CINEM mang đến trải nghiệm điện ảnh đỉnh cao với công nghệ phòng chiếu laser sắc nét và dịch vụ đặt vé trực tuyến thông minh.
          </p>

          <div className="pt-1">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-gray-100 text-gray-700 text-xs font-bold border border-gray-200">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>Đã Đăng Ký Bộ Công Thương</span>
            </span>
          </div>
        </div>

        {/* Col 2: Phim & Góc Điện Ảnh */}
        <div>
          <h4 className="font-black text-gray-900 text-xs uppercase tracking-wider mb-4 border-l-3 border-[#034ea2] pl-2.5">
            Phim & Góc Điện Ảnh
          </h4>
          <ul className="space-y-2.5 text-xs font-semibold text-gray-600">
            <li>
              <a href="#movies" className="hover:text-[#f26b38] transition-colors">
                Phim đang chiếu rạp
              </a>
            </li>
            <li>
              <a href="#movies" className="hover:text-[#f26b38] transition-colors">
                Phim sắp khởi chiếu
              </a>
            </li>
            <li>
              <a href="#blog" className="hover:text-[#f26b38] transition-colors">
                Bình luận & Đánh giá phim
              </a>
            </li>
            <li>
              <a href="#blog" className="hover:text-[#f26b38] transition-colors">
                Blog điện ảnh CINEM Star
              </a>
            </li>
            <li>
              <a href="#cinemas" className="hover:text-[#f26b38] transition-colors">
                Phòng chiếu IMAX Laser cao cấp
              </a>
            </li>
          </ul>
        </div>

        {/* Col 3: Hỗ Trợ & Quy Định */}
        <div>
          <h4 className="font-black text-gray-900 text-xs uppercase tracking-wider mb-4 border-l-3 border-[#034ea2] pl-2.5">
            Hỗ Trợ & Quy Định
          </h4>
          <ul className="space-y-2.5 text-xs font-semibold text-gray-600">
            <li>
              <a href="#faq" className="hover:text-[#f26b38] transition-colors">
                Điều khoản và quy định sử dụng
              </a>
            </li>
            <li>
              <a href="#faq" className="hover:text-[#f26b38] transition-colors">
                Chính sách bảo mật thông tin
              </a>
            </li>
            <li>
              <a href="#faq" className="hover:text-[#f26b38] transition-colors">
                Quy định đổi trả và hoàn vé
              </a>
            </li>
            <li>
              <a href="#faq" className="hover:text-[#f26b38] transition-colors">
                Chính sách bắp nước & combo tại rạp
              </a>
            </li>
            <li>
              <a href="#faq" className="hover:text-[#f26b38] transition-colors">
                Câu hỏi thường gặp (FAQ)
              </a>
            </li>
          </ul>
        </div>

        {/* Col 4: Chăm Sóc Khách Hàng */}
        <div>
          <h4 className="font-black text-gray-900 text-xs uppercase tracking-wider mb-4 border-l-3 border-[#f26b38] pl-2.5">
            Chăm Sóc Khách Hàng
          </h4>
          <div className="space-y-3 text-xs text-gray-600 font-medium">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-orange-100 text-[#f26b38] flex items-center justify-center shrink-0">
                <Phone className="w-3.5 h-3.5" />
              </div>
              <div>
                <span className="text-gray-400 block text-[10px] font-bold">HOTLINE CSKH</span>
                <span className="font-black text-[#f26b38] text-sm">1900 6868</span> (8:00 - 22:00)
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-blue-100 text-[#034ea2] flex items-center justify-center shrink-0">
                <Mail className="w-3.5 h-3.5" />
              </div>
              <div>
                <span className="text-gray-400 block text-[10px] font-bold">EMAIL LIÊN HỆ</span>
                <span className="font-bold text-gray-800">support@cinem.vn</span>
              </div>
            </div>

            <div className="flex items-start gap-2.5 pt-1">
              <div className="w-7 h-7 rounded-lg bg-gray-100 text-gray-500 flex items-center justify-center shrink-0 mt-0.5">
                <MapPin className="w-3.5 h-3.5" />
              </div>
              <div>
                <span className="text-gray-400 block text-[10px] font-bold">TRỤ SỞ CHÍNH</span>
                <span className="text-gray-700">Tầng 5, Trung Tâm Thương Mại, TP. Hồ Chí Minh</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Chân Trang Bản Quyền */}
      <div className="bg-[#f8f9fa] border-t border-gray-200 py-5 text-center text-xs text-gray-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2 font-medium">
          <p>© 2026 CINEM VIETNAM. Bản quyền thuộc về Hệ thống rạp chiếu phim CINEM.</p>
          <div className="flex items-center gap-4 text-gray-500 text-[11px]">
            <a href="#privacy" className="hover:text-[#f26b38]">Bảo mật</a>
            <span>•</span>
            <a href="#terms" className="hover:text-[#f26b38]">Điều khoản</a>
            <span>•</span>
            <a href="#sitemap" className="hover:text-[#f26b38]">Sơ đồ website</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
