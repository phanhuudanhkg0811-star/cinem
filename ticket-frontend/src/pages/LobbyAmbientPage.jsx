import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { Film, Clock, QrCode, Star, Tv, ArrowLeft, Volume2, Sparkles, Maximize2, Minimize2 } from 'lucide-react';
import movieService from '../services/movieService';
import showtimesData from '../mock/showtimes.json';

export default function LobbyAmbientPage() {
  const [movies, setMovies] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [isFullscreen, setIsFullscreen] = useState(false);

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

  // Auto rotate featured movie every 9 seconds
  useEffect(() => {
    if (movies.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % movies.length);
    }, 9000);
    return () => clearInterval(interval);
  }, [movies.length]);

  const activeMovie = movies[currentIndex] || movies[0];

  const movieMap = useMemo(() => {
    const map = {};
    movies.forEach((m) => {
      map[m.id] = m;
    });
    return map;
  }, [movies]);

  // Dynamic showtimes for lobby board (Next 5 showtimes)
  const upcomingShowtimes = useMemo(() => {
    return showtimesData.slice(0, 5).map((st, idx) => {
      const movie = movieMap[st.movieId] || { title: 'Phim Chiếu Rạp', duration: 120 };
      const statusList = [
        { label: 'Đang Soát Vé', color: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' },
        { label: 'Sắp Chiếu', color: 'bg-amber-500/20 text-amber-300 border-amber-500/30' },
        { label: 'Đang Mở Bán', color: 'bg-blue-500/20 text-blue-300 border-blue-500/30' },
      ];
      const status = statusList[idx % statusList.length];

      return {
        ...st,
        movieTitle: movie.title,
        duration: movie.duration,
        status,
      };
    });
  }, [movieMap]);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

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
    <div className="fixed inset-0 z-50 bg-[#07090e] text-white flex flex-col justify-between overflow-hidden select-none font-sans">
      {/* ================= TOP SIGNAGE HEADER ================= */}
      <header className="px-6 sm:px-10 py-4 border-b border-white/10 bg-black/75 backdrop-blur-md flex items-center justify-between shrink-0 z-20">
        {/* Logo CINEM TV & Controls */}
        <div className="flex items-center gap-4">
          <Link
            to="/"
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold text-gray-200 transition-colors"
            title="Thoát chế độ sảnh TV"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Thoát Sảnh</span>
          </Link>

          <button
            type="button"
            onClick={toggleFullscreen}
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-gray-300 transition-colors cursor-pointer"
            title="Bật/Tắt Toàn Màn Hình"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>

          <div className="h-6 w-px bg-white/20 hidden sm:block" />

          <div className="flex items-baseline font-black text-2xl sm:text-3xl tracking-tight leading-none">
            <span className="text-[#034ea2]">CIN</span>
            <span className="text-[#f26b38]">EM</span>
            <span className="text-[10px] sm:text-xs text-gray-400 font-extrabold tracking-widest ml-2 uppercase">
              LOBBY SIGNAGE
            </span>
          </div>
        </div>

        {/* Live Status Badge */}
        <div className="hidden md:flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-xs font-black tracking-wider uppercase">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
          <span>HỆ THỐNG RẠP SẴN SÀNG • PHÒNG CHIẾU HOẠT ĐỘNG</span>
        </div>

        {/* Realtime Live Clock */}
        <div className="text-right">
          <div className="text-2xl sm:text-3xl font-black font-mono text-white tracking-widest">
            {formatClock(currentTime)}
          </div>
          <div className="text-[11px] text-gray-400 font-medium capitalize hidden sm:block">
            {formatDate(currentTime)}
          </div>
        </div>
      </header>

      {/* ================= MAIN LOBBY STAGE ================= */}
      <main className="flex-1 relative grid grid-cols-12 overflow-hidden">
        {/* Cột trái: Featured Movie Showcase với Motion Ken Burns (7 Cột) */}
        <div className="col-span-12 lg:col-span-7 relative h-full flex flex-col justify-end p-8 sm:p-14 overflow-hidden">
          {activeMovie && (
            <AnimatePresence mode="wait">
              <motion.div
                key={activeMovie.id}
                initial={{ opacity: 0, scale: 1.08 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
                className="absolute inset-0 z-0"
              >
                <img
                  src={activeMovie.backdropUrl}
                  alt={activeMovie.title}
                  className="w-full h-full object-cover object-center"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#07090e] via-[#07090e]/65 to-black/30" />
                <div className="absolute inset-0 bg-gradient-to-r from-[#07090e] via-[#07090e]/75 to-transparent" />
              </motion.div>
            </AnimatePresence>
          )}

          {/* Movie Details On Stage */}
          {activeMovie && (
            <AnimatePresence mode="wait">
              <motion.div
                key={activeMovie.id}
                initial={{ opacity: 0, y: 35 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -25 }}
                transition={{ duration: 0.6, delay: 0.15 }}
                className="relative z-10 max-w-2xl space-y-4"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-3 py-1 rounded-full bg-[#f26b38] text-white text-xs font-black uppercase tracking-wider marquee-glow-badge border border-orange-300">
                    PHIM NỔI BẬT HÔM NAY
                  </span>
                  <span className="px-2.5 py-1 rounded bg-white/20 text-white text-xs font-bold border border-white/30 font-mono">
                    {activeMovie.formats.join(' • ')}
                  </span>
                </div>

                <h1 className="text-3xl sm:text-5xl font-black text-white uppercase tracking-tight drop-shadow-xl leading-tight">
                  {activeMovie.title}
                </h1>

                <div className="flex flex-wrap items-center gap-3 text-sm font-semibold text-gray-200">
                  <span className="flex items-center gap-1.5 text-[#f26b38] font-bold text-base">
                    <Star className="w-5 h-5 fill-current" />
                    <span>{activeMovie.rating} / 10</span>
                  </span>
                  <span>•</span>
                  <span>Thời lượng: {activeMovie.duration} Phút</span>
                  <span>•</span>
                  <span>{activeMovie.genres.join(', ')}</span>
                </div>

                <p className="text-sm text-gray-300 line-clamp-3 leading-relaxed max-w-xl">
                  {activeMovie.synopsis}
                </p>

                {/* Progress bar countdown to next film */}
                <div className="pt-2 flex items-center gap-3 max-w-sm">
                  <div className="flex-1 h-1.5 bg-white/20 rounded-full overflow-hidden">
                    <motion.div
                      key={`prog-${activeMovie.id}`}
                      initial={{ width: '0%' }}
                      animate={{ width: '100%' }}
                      transition={{ duration: 9, ease: 'linear' }}
                      className="h-full bg-gradient-to-r from-[#034ea2] to-[#f26b38]"
                    />
                  </div>
                  <span className="text-[10px] font-mono text-gray-400">
                    Phim {currentIndex + 1}/{movies.length}
                  </span>
                </div>
              </motion.div>
            </AnimatePresence>
          )}
        </div>

        {/* Cột phải: Live Hall Showtimes Board (5 Cột) */}
        <div className="col-span-12 lg:col-span-5 bg-[#0e111a]/95 border-l border-white/10 p-6 sm:p-8 flex flex-col justify-between z-10 backdrop-blur-md">
          <div className="space-y-4">
            {/* Header bảng FIDS */}
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div className="flex items-center gap-2.5">
                <Tv className="w-5 h-5 text-[#f26b38]" />
                <div>
                  <h3 className="text-sm font-black text-white uppercase tracking-wider">
                    BẢNG SUẤT CHIẾU TRỰC TIẾP
                  </h3>
                  <span className="text-[10px] text-gray-400 block font-mono">
                    NOW SHOWING • FIDS REALTIME
                  </span>
                </div>
              </div>
              <span className="text-[10px] font-mono text-emerald-400 font-bold bg-emerald-500/20 px-2.5 py-1 rounded-full border border-emerald-500/30">
                LIVE
              </span>
            </div>

            {/* List of upcoming halls with rich format */}
            <div className="space-y-2.5">
              {upcomingShowtimes.map((st, i) => (
                <div
                  key={st.id || i}
                  className="p-3 rounded-xl bg-white/[0.04] border border-white/10 hover:border-white/20 transition-all space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-black text-[#f26b38] bg-orange-500/10 px-2 py-0.5 rounded">
                        {st.startTime || st.time}
                      </span>
                      <span className="text-xs font-black text-white">
                        {st.roomName || 'Phòng 01'}
                      </span>
                    </div>

                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${st.status.color}`}>
                      {st.status.label}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs pt-0.5">
                    <h4 className="font-bold text-gray-200 truncate pr-2">
                      {st.movieTitle}
                    </h4>
                    <span className="text-[10px] font-mono font-bold text-gray-400 shrink-0">
                      {st.format}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* QR Code Card for Mobile Quick Booking */}
          <div className="mt-4 p-4 rounded-2xl bg-gradient-to-r from-[#034ea2]/30 via-black/40 to-[#f26b38]/30 border border-white/15 flex items-center gap-4 shadow-xl">
            <div className="w-18 h-18 bg-white p-1.5 rounded-xl flex items-center justify-center shrink-0 shadow-lg border border-white/80">
              <QrCode className="w-14 h-14 text-gray-900" />
            </div>
            <div>
              <span className="text-[10px] font-black text-[#f26b38] uppercase tracking-widest block">
                ĐẶT VÉ TRÊN ĐIỆN THOẠI
              </span>
              <h4 className="text-xs font-bold text-white leading-snug mt-0.5">
                Quét mã QR bằng Camera điện thoại để đặt vé ngay mà không cần xếp hàng
              </h4>
              <span className="text-[10px] font-mono text-gray-400 mt-1 block">
                cinem.vn • Chọn ghế tức thì
              </span>
            </div>
          </div>
        </div>
      </main>

      {/* ================= BOTTOM TICKER BAR ================= */}
      <footer className="px-6 sm:px-10 py-3 bg-[#05060a] border-t border-white/10 flex items-center justify-between text-xs text-gray-400 shrink-0 z-20">
        <div className="flex items-center gap-3 overflow-hidden">
          <span className="px-2 py-0.5 rounded bg-[#f26b38] text-white text-[10px] font-black uppercase shrink-0">
            THÔNG BÁO RẠP
          </span>
          <p className="truncate text-gray-300 font-medium">
            Chào mừng quý khách đến với Hệ thống rạp chiếu phim CINEM • Khán giả vui lòng giữ gìn vệ sinh chung và chuẩn bị sẵn mã QR để soát vé vào rạp nhanh chóng.
          </p>
        </div>

        <div className="flex items-center gap-4 shrink-0 font-mono text-[11px] text-gray-500 hidden sm:flex">
          <span>CINEM LOBBY OS v2.1</span>
          <span>•</span>
          <span>F11 TO FULLSCREEN</span>
        </div>
      </footer>
    </div>
  );
}
