import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { Film, Clock, QrCode, Star, Tv, ArrowLeft, Volume2, Sparkles } from 'lucide-react';
import movieService from '../services/movieService';
import showtimesData from '../mock/showtimes.json';

export default function LobbyAmbientPage() {
  const [movies, setMovies] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [currentTime, setCurrentTime] = useState(new Date());

  // Realtime clock ticker
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Fetch movies
  useEffect(() => {
    async function load() {
      const data = await movieService.getMovies();
      setMovies(data);
    }
    load();
  }, []);

  // Auto rotate featured movie every 8 seconds
  useEffect(() => {
    if (movies.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % movies.length);
    }, 8000);
    return () => clearInterval(interval);
  }, [movies.length]);

  const activeMovie = movies[currentIndex] || movies[0];

  const formatClock = (date) => {
    return date.toLocaleTimeString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  };

  const formatDate = (date) => {
    return date.toLocaleDateString('vi-VN', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#0a0c10] text-white flex flex-col justify-between overflow-hidden select-none">
      {/* ================= TOP SIGNAGE HEADER ================= */}
      <header className="px-8 py-5 border-b border-white/10 bg-black/60 backdrop-blur-md flex items-center justify-between shrink-0 z-20">
        {/* Logo CINEM TV */}
        <div className="flex items-center gap-4">
          <Link
            to="/"
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold text-gray-300 transition-colors"
            title="Thoát chế độ sảnh TV"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Về Website</span>
          </Link>

          <div className="h-6 w-px bg-white/20" />

          <div className="flex items-baseline font-black text-3xl tracking-tight leading-none">
            <span className="text-[#034ea2]">CIN</span>
            <span className="text-[#f26b38]">EM</span>
            <span className="text-xs text-gray-400 font-extrabold tracking-widest ml-2 uppercase">
              LOBBY SIGNAGE
            </span>
          </div>
        </div>

        {/* Live Status Badge */}
        <div className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 text-xs font-black tracking-wider uppercase">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
          <span>HỆ THỐNG RẠP ĐANG HOẠT ĐỘNG • 22°C</span>
        </div>

        {/* Realtime Live Clock */}
        <div className="text-right">
          <div className="text-2xl sm:text-3xl font-black font-mono text-white tracking-wider">
            {formatClock(currentTime)}
          </div>
          <div className="text-xs text-gray-400 font-medium capitalize">
            {formatDate(currentTime)}
          </div>
        </div>
      </header>

      {/* ================= MAIN LOBBY STAGE ================= */}
      <main className="flex-1 relative grid grid-cols-12 overflow-hidden">
        {/* Cột trái: Featured Movie Showcase với Motion Crossfade (8 Cột) */}
        <div className="col-span-12 lg:col-span-8 relative h-full flex flex-col justify-end p-8 sm:p-12 overflow-hidden">
          {activeMovie && (
            <AnimatePresence mode="wait">
              <motion.div
                key={activeMovie.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 1 }}
                className="absolute inset-0 z-0"
              >
                <img
                  src={activeMovie.backdropUrl}
                  alt={activeMovie.title}
                  className="w-full h-full object-cover object-center scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0a0c10] via-[#0a0c10]/60 to-transparent" />
                <div className="absolute inset-0 bg-gradient-to-r from-[#0a0c10] via-[#0a0c10]/70 to-transparent" />
              </motion.div>
            </AnimatePresence>
          )}

          {/* Movie Details On Stage */}
          {activeMovie && (
            <AnimatePresence mode="wait">
              <motion.div
                key={activeMovie.id}
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.6, delay: 0.2 }}
                className="relative z-10 max-w-2xl space-y-4"
              >
                <div className="flex items-center gap-2">
                  <span className="px-3 py-1 rounded bg-[#f26b38] text-white text-xs font-black uppercase tracking-wider marquee-glow-badge">
                    PHIM ĐANG CHIẾU HÔM NAY
                  </span>
                  <span className="px-2.5 py-0.5 rounded bg-white/20 text-white text-xs font-bold border border-white/30 font-mono">
                    {activeMovie.formats.join(' • ')}
                  </span>
                </div>

                <h1 className="text-3xl sm:text-5xl font-black text-white uppercase tracking-tight drop-shadow-lg leading-tight">
                  {activeMovie.title}
                </h1>

                <div className="flex items-center gap-4 text-sm font-semibold text-gray-200">
                  <span className="flex items-center gap-1.5 text-[#f26b38] font-bold text-base">
                    <Star className="w-5 h-5 fill-current" />
                    <span>{activeMovie.rating} / 10</span>
                  </span>
                  <span>•</span>
                  <span>Thời lượng: {activeMovie.duration} Phút</span>
                  <span>•</span>
                  <span>Thể loại: {activeMovie.genres.join(', ')}</span>
                </div>

                <p className="text-sm text-gray-300 line-clamp-3 leading-relaxed max-w-xl">
                  {activeMovie.synopsis}
                </p>

                <div className="pt-2 flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-[#f26b38] animate-ping" />
                  <span className="text-xs font-bold text-orange-300">
                    Màn hình tự động cập nhật trailer và lịch chiếu tiếp theo
                  </span>
                </div>
              </motion.div>
            </AnimatePresence>
          )}
        </div>

        {/* Cột phải: Live Hall Showtimes Board (4 Cột) */}
        <div className="col-span-12 lg:col-span-4 bg-[#10131b]/95 border-l border-white/10 p-6 flex flex-col justify-between z-10 backdrop-blur-md">
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div className="flex items-center gap-2">
                <Tv className="w-4 h-4 text-[#f26b38]" />
                <h3 className="text-sm font-black text-white uppercase tracking-wider">
                  BẢNG SUẤT CHIẾU SẮP MỞ
                </h3>
              </div>
              <span className="text-[10px] font-mono text-emerald-400 font-bold bg-emerald-500/20 px-2 py-0.5 rounded">
                LIVE REALTIME
              </span>
            </div>

            {/* List of upcoming halls */}
            <div className="space-y-3">
              <div className="p-3.5 rounded-xl bg-white/5 border border-white/10 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-[#f26b38]">HALL 01 • IMAX LASER</span>
                  <span className="text-[10px] font-bold bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded">
                    Sắp chiếu (19:30)
                  </span>
                </div>
                <h4 className="text-sm font-bold text-white truncate">Dune: Hành Tinh Cát - Phần Hai</h4>
                <div className="flex items-center justify-between text-xs text-gray-400 pt-1 border-t border-white/5">
                  <span>Ghế: 88/100 đã bán (88%)</span>
                  <span className="font-bold text-emerald-400">Còn 12 ghế VIP</span>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-white/5 border border-white/10 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-blue-400">HALL 02 • DOLBY ATMOS</span>
                  <span className="text-[10px] font-bold bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded">
                    Đang soát vé (20:00)
                  </span>
                </div>
                <h4 className="text-sm font-bold text-white truncate">Mai</h4>
                <div className="flex items-center justify-between text-xs text-gray-400 pt-1 border-t border-white/5">
                  <span>Ghế: 74/100 đã bán (74%)</span>
                  <span className="font-bold text-emerald-400">Mời vào rạp</span>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-white/5 border border-white/10 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-purple-400">HALL 03 • CINEMA STANDARD</span>
                  <span className="text-[10px] font-bold bg-white/10 text-gray-300 px-2 py-0.5 rounded">
                    Suất tối (20:45)
                  </span>
                </div>
                <h4 className="text-sm font-bold text-white truncate">Quật Mộ Trùng Ma</h4>
                <div className="flex items-center justify-between text-xs text-gray-400 pt-1 border-t border-white/5">
                  <span>Ghế: 52/100 đã bán (52%)</span>
                  <span className="font-bold text-orange-400">Đang mở bán</span>
                </div>
              </div>
            </div>
          </div>

          {/* QR Code Big for Mobile Quick Booking */}
          <div className="mt-4 p-4 rounded-2xl bg-gradient-to-tr from-[#034ea2]/40 to-[#f26b38]/40 border border-white/15 flex items-center gap-4">
            <div className="w-20 h-20 bg-white p-1 rounded-xl flex items-center justify-center shrink-0 shadow-lg">
              <QrCode className="w-16 h-16 text-[#f26b38]" />
            </div>
            <div>
              <span className="text-[10px] font-black text-orange-300 uppercase tracking-widest block">
                ĐẶT VÉ NHANH
              </span>
              <h4 className="text-xs font-bold text-white leading-snug">
                Quét mã bằng camera điện thoại để đặt vé và giữ chỗ tức thì
              </h4>
            </div>
          </div>
        </div>
      </main>

      {/* ================= BOTTOM TICKER BAR ================= */}
      <footer className="px-8 py-3 bg-[#08090d] border-t border-white/10 flex items-center justify-between text-xs text-gray-400 shrink-0 z-20">
        <div className="flex items-center gap-3 overflow-hidden">
          <span className="px-2 py-0.5 rounded bg-[#f26b38] text-white text-[10px] font-black uppercase shrink-0">
            THÔNG BÁO RẠP
          </span>
          <p className="truncate text-gray-300 font-medium">
            Chào mừng quý khách đến với Hệ thống rạp chiếu phim CINEM • Vui lòng giữ gìn trật tự và không quay phim, chụp ảnh trong phòng chiếu.
          </p>
        </div>

        <div className="flex items-center gap-4 shrink-0 font-mono text-[11px] text-gray-500">
          <span>CINEM LOBBY OS v2.0</span>
          <span>•</span>
          <span>F11 TO FULLSCREEN</span>
        </div>
      </footer>
    </div>
  );
}
