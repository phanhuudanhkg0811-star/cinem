import { Film, Phone, Mail, MapPin, Award, CheckCircle2 } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="bg-[#1a1a1a] text-gray-400 text-sm border-t border-gray-800">
      {/* Top Features Bar */}
      <div className="border-b border-gray-800/80 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-2 md:grid-cols-4 gap-6 text-center md:text-left">
          <div className="flex items-center justify-center md:justify-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-white/5 flex items-center justify-center text-[#f26b38]">
              <Film className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-bold text-white text-xs sm:text-sm">Trải Nghiệm Đẳng Cấp</h4>
              <p className="text-[11px] text-gray-400">Hình ảnh sắc nét, âm thanh Dolby 7.1</p>
            </div>
          </div>

          <div className="flex items-center justify-center md:justify-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-white/5 flex items-center justify-center text-[#034ea2]">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-bold text-white text-xs sm:text-sm">Mua Vé Tiện Lợi</h4>
              <p className="text-[11px] text-gray-400">Đặt vé 60s, không lo xếp hàng chờ</p>
            </div>
          </div>

          <div className="flex items-center justify-center md:justify-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-white/5 flex items-center justify-center text-[#f26b38]">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-bold text-white text-xs sm:text-sm">Galaxy Star Rewards</h4>
              <p className="text-[11px] text-gray-400">Tích điểm đổi bắp nước và vé miễn phí</p>
            </div>
          </div>

          <div className="flex items-center justify-center md:justify-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-white/5 flex items-center justify-center text-emerald-500">
              <Phone className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-bold text-white text-xs sm:text-sm">Hỗ Trợ Tận Tâm</h4>
              <p className="text-[11px] text-gray-400">Hotline 1900 2224 giải đáp 24/7</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main 4-Column Footer */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
        {/* Col 1: Giới thiệu Galaxy */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[#f26b38] flex items-center justify-center text-white font-bold">
              <Film className="w-4 h-4" />
            </div>
            <div className="flex items-center font-black text-lg">
              <span className="text-[#034ea2]">GALAXY</span>
              <span className="text-[#f26b38] ml-1">CINEMA</span>
            </div>
          </div>
          <p className="text-xs text-gray-400 leading-relaxed">
            Hệ thống rạp chiếu phim hiện đại hàng đầu Việt Nam, cam kết đem đến những trải nghiệm giải trí điện ảnh thăng hoa nhất.
          </p>
          <div className="pt-2">
            <div className="inline-block px-3 py-1 rounded bg-white/10 text-xs font-semibold text-gray-300 border border-white/15">
              Đã Đăng Ký Bộ Công Thương
            </div>
          </div>
        </div>

        {/* Col 2: Góc Điện Ảnh */}
        <div>
          <h4 className="font-bold text-white text-xs uppercase tracking-wider mb-3.5 border-l-2 border-[#034ea2] pl-2">
            Góc Điện Ảnh
          </h4>
          <ul className="space-y-2 text-xs">
            <li><a href="#blog" className="hover:text-[#f26b38] transition-colors">Thể loại phim nổi bật</a></li>
            <li><a href="#blog" className="hover:text-[#f26b38] transition-colors">Bình luận phim mới</a></li>
            <li><a href="#blog" className="hover:text-[#f26b38] transition-colors">Blog điện ảnh Galaxy</a></li>
            <li><a href="#blog" className="hover:text-[#f26b38] transition-colors">Phim hay tháng 10/2026</a></li>
          </ul>
        </div>

        {/* Col 3: Hỗ Trợ Khách Hàng */}
        <div>
          <h4 className="font-bold text-white text-xs uppercase tracking-wider mb-3.5 border-l-2 border-[#034ea2] pl-2">
            Hỗ Trợ Khách Hàng
          </h4>
          <ul className="space-y-2 text-xs">
            <li><a href="#faq" className="hover:text-[#f26b38] transition-colors">Góp ý & Khiếu nại</a></li>
            <li><a href="#faq" className="hover:text-[#f26b38] transition-colors">Câu hỏi thường gặp (FAQ)</a></li>
            <li><a href="#faq" className="hover:text-[#f26b38] transition-colors">Quy chế hoạt động rạp</a></li>
            <li><a href="#faq" className="hover:text-[#f26b38] transition-colors">Chính sách bảo mật thông tin</a></li>
          </ul>
        </div>

        {/* Col 4: Chăm Sóc Khách Hàng & Liên Hệ */}
        <div>
          <h4 className="font-bold text-white text-xs uppercase tracking-wider mb-3.5 border-l-2 border-[#f26b38] pl-2">
            Chăm Sóc Khách Hàng
          </h4>
          <div className="space-y-2.5 text-xs">
            <div className="flex items-center gap-2">
              <Phone className="w-3.5 h-3.5 text-[#f26b38]" />
              <span>Hotline: <strong className="text-white">1900 2224</strong> (8:00 - 22:00)</span>
            </div>
            <div className="flex items-center gap-2">
              <Mail className="w-3.5 h-3.5 text-[#f26b38]" />
              <span>Email: <strong className="text-white">cskh@galaxycine.vn</strong></span>
            </div>
            <div className="flex items-start gap-2">
              <MapPin className="w-3.5 h-3.5 text-[#f26b38] shrink-0 mt-0.5" />
              <span>Trụ sở: TP. Hồ Chí Minh, Việt Nam</span>
            </div>
          </div>
        </div>
      </div>

      {/* Copyright */}
      <div className="border-t border-gray-800/80 py-5 text-center text-xs text-gray-500">
        <p>© 2026 GALAXY CINEMA. All rights reserved. Giao diện thiết kế theo chuẩn rạp Galaxy Cinema.</p>
      </div>
    </footer>
  );
}
