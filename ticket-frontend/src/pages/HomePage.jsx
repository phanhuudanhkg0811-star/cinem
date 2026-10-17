import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { Film, Sparkles, Search, Calendar, ChevronRight, Play, Ticket, Zap } from 'lucide-react';
import movieService from '../services/movieService';
import MovieCard from '../components/MovieCard';
import TrailerModal from '../components/TrailerModal';
import QuickBookingBar from '../components/home/QuickBookingBar';

export default function HomePage() {
  const [movies, setMovies] = useState([]);
  const [activeTab, setActiveTab] = useState('now_showing');
  const [selectedGenre, setSelectedGenre] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [trailerMovie, setTrailerMovie] = useState(null);

  useEffect(() => {
    async function fetchMovies() {
      const data = await movieService.getMovies();
      setMovies(data);
    }
    fetchMovies();
  }, []);

  // Featured hero movie (e.g. Dune 2)
  const heroMovie = movies.find((m) => m.isFeatured) || movies[0] || null;

  // All distinct genres
  const allGenres = ['all', 'Hành Động', 'Khoa Học Viễn Tưởng', 'Tâm Lý', 'Kinh Dị', 'Hoạt Hình'];

  // Filter movies
  const filteredMovies = movies.filter((movie) => {
    const matchesTab = movie.status === activeTab;
    const matchesGenre = selectedGenre === 'all' || movie.genres.includes(selectedGenre);
    const matchesSearch =
      movie.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      movie.originalTitle.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesTab && matchesGenre && matchesSearch;
  });

  return (
    <div className="min-h-screen">
      {/* ================= HERO SECTION ================= */}
      {heroMovie && (
        <section className="relative w-full h-[580px] lg:h-[640px] overflow-hidden bg-slate-950">
          {/* Backdrop Background with deep overlay */}
          <div className="absolute inset-0">
            <img
              src={heroMovie.backdropUrl}
              alt={heroMovie.title}
              className="w-full h-full object-cover object-top opacity-40 scale-105 animate-pulse duration-1000"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/70 to-slate-950/30" />
            <div className="absolute inset-0 bg-gradient-to-r from-slate-950 via-slate-950/80 to-transparent w-full lg:w-2/3" />
          </div>

          {/* Hero Content */}
          <div className="relative max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex flex-col justify-end pb-20 lg:pb-24">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="max-w-2xl space-y-4"
            >
              {/* Tag */}
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold bg-rose-600/30 border border-rose-500/40 text-rose-300 backdrop-blur-md">
                <Zap className="w-3.5 h-3.5 fill-rose-400 text-rose-400" />
                <span>PHIM BOM TẤN ĐANG CHIẾU TOÀN QUỐC</span>
              </div>

              {/* Title */}
              <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold text-white tracking-tight leading-tight">
                {heroMovie.title}
              </h1>

              {/* Sub-meta */}
              <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm text-slate-300 font-medium">
                <span className="px-2.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 font-bold">
                  ⭐ {heroMovie.rating} / 10
                </span>
                <span>{heroMovie.duration} Phút</span>
                <span>•</span>
                <span className="text-rose-400 font-semibold">{heroMovie.genres.join(', ')}</span>
                <span>•</span>
                <span className="px-2 py-0.5 rounded bg-white/10 text-white font-mono text-xs">
                  {heroMovie.formats.join(' | ')}
                </span>
              </div>

              {/* Synopsis */}
              <p className="text-sm sm:text-base text-slate-300 line-clamp-3 leading-relaxed">
                {heroMovie.synopsis}
              </p>

              {/* Action Buttons */}
              <div className="pt-2 flex flex-wrap items-center gap-3 sm:gap-4">
                <Link
                  to={`/movies/${heroMovie.id}`}
                  className="flex items-center gap-2 px-6 py-3.5 rounded-xl font-bold text-sm bg-rose-600 text-white hover:bg-rose-500 active:scale-95 transition-all shadow-lg shadow-rose-600/40"
                >
                  <Ticket className="w-4 h-4" />
                  <span>Đặt Vé Suất Chiếu Này</span>
                </Link>

                <button
                  type="button"
                  onClick={() => setTrailerMovie(heroMovie)}
                  className="flex items-center gap-2 px-5 py-3.5 rounded-xl font-semibold text-sm bg-white/10 text-white hover:bg-white/20 active:scale-95 transition-all border border-white/15 backdrop-blur-md cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-white" />
                  <span>Xem Trailer</span>
                </button>
              </div>
            </motion.div>
          </div>
        </section>
      )}

      {/* ================= GALAXY/CGV STYLE QUICK BOOKING BAR ================= */}
      <QuickBookingBar movies={movies} />

      {/* ================= FILTER & SEARCH BAR ================= */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-10 relative z-10">
        <div className="glass-panel rounded-2xl p-4 sm:p-5 shadow-2xl flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
          {/* Tabs: Now Showing vs Coming Soon */}
          <div className="flex bg-slate-900/80 p-1 rounded-xl border border-white/5">
            <button
              type="button"
              onClick={() => setActiveTab('now_showing')}
              className={`px-5 py-2.5 rounded-lg text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                activeTab === 'now_showing'
                  ? 'bg-rose-600 text-white shadow-md shadow-rose-600/30'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              🎬 Đang Chiếu Rạp
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('coming_soon')}
              className={`px-5 py-2.5 rounded-lg text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                activeTab === 'coming_soon'
                  ? 'bg-rose-600 text-white shadow-md shadow-rose-600/30'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              ⏳ Sắp Chiếu
            </button>
          </div>

          {/* Genre chips & Search */}
          <div className="flex flex-wrap items-center gap-2 flex-1 md:justify-end">
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder="Tìm tên phim..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-900/90 border border-white/10 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-rose-500 transition-colors"
              />
            </div>
          </div>
        </div>

        {/* Genre filter tags */}
        <div className="flex items-center gap-2 overflow-x-auto py-4 scrollbar-none">
          <span className="text-xs text-slate-400 whitespace-nowrap font-medium pr-1">Thể loại:</span>
          {allGenres.map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setSelectedGenre(g)}
              className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap transition-colors border cursor-pointer ${
                selectedGenre === g
                  ? 'bg-rose-500/20 text-rose-300 border-rose-500/50'
                  : 'bg-slate-900/60 text-slate-400 border-white/5 hover:text-white hover:border-white/20'
              }`}
            >
              {g === 'all' ? 'Tất Cả Thể Loại' : g}
            </button>
          ))}
        </div>
      </section>

      {/* ================= MOVIE LIST GRID WITH STAGGERED MOTION ================= */}
      <section id="movies" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold text-white tracking-tight">
              {activeTab === 'now_showing' ? 'Phim Đang Chiếu Tại Rạp' : 'Phim Sắp Khởi Chiếu'}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Chọn phim để xem chi tiết lịch chiếu và đặt chỗ ngồi trực tuyến
            </p>
          </div>

          <span className="text-xs text-slate-400 font-mono bg-slate-900 px-3 py-1.5 rounded-lg border border-white/5">
            {filteredMovies.length} bộ phim
          </span>
        </div>

        {filteredMovies.length === 0 ? (
          <div className="text-center py-16 glass-card rounded-2xl border border-white/5">
            <Film className="w-12 h-12 text-slate-600 mx-auto mb-3" />
            <h3 className="text-base font-bold text-slate-300">Không tìm thấy phim phù hợp</h3>
            <p className="text-xs text-slate-400 mt-1">Vui lòng thử tìm kiếm với từ khóa hoặc thể loại khác.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {filteredMovies.map((movie, index) => (
              <motion.div
                key={movie.id}
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: index * 0.06 }}
              >
                <MovieCard
                  movie={movie}
                  onOpenTrailer={(m) => setTrailerMovie(m)}
                />
              </motion.div>
            ))}
          </div>
        )}
      </section>

      {/* ================= HIGHLIGHT INNOVATIONS ================= */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="glass-panel rounded-3xl p-8 sm:p-10 border border-rose-500/20 bg-gradient-to-br from-slate-900/90 via-slate-900/70 to-rose-950/20 shadow-2xl">
          <div className="text-center max-w-2xl mx-auto mb-8">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold bg-rose-500/20 text-rose-300 border border-rose-500/30 mb-3">
              <Sparkles className="w-3.5 h-3.5 text-rose-400" />
              <span>CÔNG NGHỆ ĐỘT PHÁ CỦA CINEM</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
              Trải Nghiệm Điện Ảnh Thế Hệ Mới
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-2">
              Tích hợp cơ chế khoá ghế Redis và trí tuệ nhân tạo Gemini AI giúp bạn đặt vé nhanh chóng, an toàn và chính xác.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 rounded-2xl bg-slate-950/60 border border-white/5">
              <div className="w-10 h-10 rounded-xl bg-rose-500/20 text-rose-400 flex items-center justify-center font-bold mb-4 text-xl">
                ⚡
              </div>
              <h3 className="font-bold text-white text-base mb-1">Khóa Ghế Realtime (Redis)</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Độ trễ &lt; 1 giây. Tự động giữ chỗ trong 5 phút TTL, loại bỏ 100% tình trạng hai người cùng đặt trùng một vị trí ghế.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-slate-950/60 border border-white/5">
              <div className="w-10 h-10 rounded-xl bg-purple-500/20 text-purple-400 flex items-center justify-center font-bold mb-4 text-xl">
                🤖
              </div>
              <h3 className="font-bold text-white text-base mb-1">CinemBot AI (RAG Pipeline)</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Trợ lý ảo AI thông minh, hỗ trợ tư vấn chọn phim, giải đáp lịch chiếu, độ tuổi và chính sách rạp chính xác, không hallucination.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-slate-950/60 border border-white/5">
              <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center font-bold mb-4 text-xl">
                🎟️
              </div>
              <h3 className="font-bold text-white text-base mb-1">Vé Điện Tử QR Siêu Tốc</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Nhận vé tức thì sau thanh toán. Quét mã QR tại cổng soát vé trong vòng 1 giây, không cần xếp hàng đổi vé giấy tại quầy.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Trailer Modal */}
      <TrailerModal movie={trailerMovie} onClose={() => setTrailerMovie(null)} />
    </div>
  );
}
