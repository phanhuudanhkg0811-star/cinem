import { Film, GraduationCap } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="bg-white text-gray-600 text-sm border-t border-gray-200 mt-20">
      {/* ================= MAIN 4-COLUMN FOOTER ================= */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 md:grid-cols-4 gap-10">
        {/* Col 1: Thương hiệu CINEM & Ghi chú Đồ án Sinh viên */}
        <div className="space-y-4">
          <Link to="/" className="inline-flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-[#034ea2] to-[#f26b38] flex items-center justify-center text-white font-bold shadow-xs">
              <Film className="w-4 h-4" />
            </div>
            <div className="flex items-baseline tracking-tight font-black text-2xl leading-none">
              <span className="text-[#034ea2]">CIN</span>
              <span className="text-[#f26b38]">EM</span>
              <span className="text-[10px] text-gray-400 font-extrabold tracking-widest ml-1.5 uppercase">
                CINEMAS
              </span>
            </div>
          </Link>

          <p className="text-xs text-gray-500 leading-relaxed">
            Nền tảng đặt vé xem phim trực tuyến hiện đại với trải nghiệm chọn ghế tương tác, vé xé điện tử rạp phim và dải lịch chiếu thời gian thực.
          </p>

          {/* Ghi chú đồ án sinh viên chỉn chu */}
          <div className="p-3 rounded-xl bg-gray-50 border border-gray-200/80 space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-bold text-gray-700">
              <GraduationCap className="w-4 h-4 text-[#034ea2]" />
              <span>Dự Án Đồ Án Môn Học</span>
            </div>
            <p className="text-[11px] text-gray-500 leading-normal">
              Được xây dựng phục vụ mục đích học tập & nghiên cứu phát triển ứng dụng web (Non-commercial Project).
            </p>
          </div>

          {/* Công nghệ chuẩn điện ảnh */}
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-gray-100 text-gray-700 border border-gray-200">
              IMAX Laser
            </span>
            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-gray-100 text-gray-700 border border-gray-200">
              Dolby Atmos
            </span>
            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-gray-100 text-gray-700 border border-gray-200">
              RealD 3D
            </span>
          </div>
        </div>

        {/* Col 2: Phim & Suất Chiếu */}
        <div className="space-y-3">
          <h4 className="font-black text-gray-900 text-xs uppercase tracking-wider border-l-2 border-[#034ea2] pl-2.5">
            Phim & Lịch Chiếu
          </h4>
          <ul className="space-y-2 text-xs text-gray-500 font-medium">
            <li>
              <a href="#movies" className="hover:text-[#f26b38] transition-colors">
                Phim đang chiếu tại rạp
              </a>
            </li>
            <li>
              <a href="#movies" className="hover:text-[#f26b38] transition-colors">
                Phim sắp khởi chiếu
              </a>
            </li>
            <li>
              <a href="#showtimes" className="hover:text-[#f26b38] transition-colors">
                Lịch chiếu Film Strip theo ngày
              </a>
            </li>
            <li>
              <Link to="/my-tickets" className="hover:text-[#f26b38] transition-colors">
                Vé của tôi & Mã QR soát vé
              </Link>
            </li>
            <li>
              <Link to="/lobby" className="hover:text-[#f26b38] transition-colors">
                Chế độ sảnh rạp Digital Signage TV
              </Link>
            </li>
          </ul>
        </div>

        {/* Col 3: Quy Định & Hướng Dẫn */}
        <div className="space-y-3">
          <h4 className="font-black text-gray-900 text-xs uppercase tracking-wider border-l-2 border-[#034ea2] pl-2.5">
            Quy Định & Trải Nghiệm
          </h4>
          <ul className="space-y-2 text-xs text-gray-500 font-medium">
            <li>
              <a href="#faq" className="hover:text-[#f26b38] transition-colors">
                Quy định phân loại độ tuổi (P, C13, C16, C18)
              </a>
            </li>
            <li>
              <a href="#faq" className="hover:text-[#f26b38] transition-colors">
                Hướng dẫn đặt vé và giữ chỗ tức thì
              </a>
            </li>
            <li>
              <a href="#faq" className="hover:text-[#f26b38] transition-colors">
                Quy trình soát vé điện tử tại cửa phòng chiếu
              </a>
            </li>
            <li>
              <a href="#faq" className="hover:text-[#f26b38] transition-colors">
                Chính sách bảo mật thông tin người dùng
              </a>
            </li>
            <li>
              <a href="#faq" className="hover:text-[#f26b38] transition-colors">
                Quy định bắp nước và vệ sinh rạp
              </a>
            </li>
          </ul>
        </div>

        {/* Col 4: Thông Tin Dự Án & Trợ Lý Rạp */}
        <div className="space-y-3">
          <h4 className="font-black text-gray-900 text-xs uppercase tracking-wider border-l-2 border-[#f26b38] pl-2.5">
            Trợ Lý & Đồ Án
          </h4>
          <p className="text-xs text-gray-500 leading-relaxed">
            Hệ thống tích hợp trợ lý điện ảnh <strong>CinemBot</strong> hỗ trợ gợi ý phim, giải đáp suất chiếu và tư vấn combo bắp nước trực tiếp.
          </p>

          <div className="pt-1 space-y-2 text-xs text-gray-500">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span className="font-mono text-[11px]">Trạng thái: <strong>Sẵn sàng trải nghiệm</strong></span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-mono text-gray-400">Phiên bản giao diện:</span>
              <span className="text-[11px] font-mono font-bold text-gray-700">CINEM v2.2</span>
            </div>
          </div>
        </div>
      </div>

      {/* ================= BOTTOM BAR BẢN QUYỀN & ĐỐI TÁC ================= */}
      <div className="bg-[#f8f9fa] border-t border-gray-200 py-6 text-xs text-gray-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="text-center md:text-left">
            <p className="font-semibold text-gray-700">
              © 2026 CINEM VIETNAM • Đồ án sinh viên phát triển hệ thống bán vé rạp chiếu phim
            </p>
            <p className="text-[11px] text-gray-400 mt-0.5">
              Toàn bộ dữ liệu phim và hình ảnh phục vụ mục đích minh họa và học tập nghiên cứu.
            </p>
          </div>

          {/* Logo đối tác công nghệ và định dạng rạp (Monochrome / Grayscale sạch sẽ) */}
          <div className="flex flex-wrap items-center justify-center gap-4 text-[10px] font-mono font-extrabold text-gray-400 select-none">
            <span className="hover:text-gray-700 transition-colors">DOLBY ATMOS</span>
            <span>•</span>
            <span className="hover:text-gray-700 transition-colors">IMAX</span>
            <span>•</span>
            <span className="hover:text-gray-700 transition-colors">BARCO LASER</span>
            <span>•</span>
            <span className="hover:text-gray-700 transition-colors">MOCK PAYMENTS</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
