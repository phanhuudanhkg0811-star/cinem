import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { Film, Search, Play, Ticket, Star, Sparkles, Tv, Heart, QrCode } from 'lucide-react';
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

  // Featured hero movie
  const heroMovie = movies.find((m) => m.isFeatured) || movies[0] || null;

  // Distinct genres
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
    <div className="min-h-screen bg-[#0b0c0e]">
      {/* ================= HERO SECTION ================= */}
      {heroMovie && (
        <section className="relative w-full h-[520px] lg:h-[600px] overflow-hidden bg-black">
          {/* Backdrop Image */}
          <div className="absolute inset-0">
            <img
              src={heroMovie.backdropUrl}
              alt={heroMovie.title}
              className="w-full h-full object-cover object-top opacity-50"
            />
            {/* Cinematic Gradient Vignette */}
            <div className="absolute inset-0 bg-gradient-to-t from-[#0b0c0e] via-[#0b0c0e]/60 to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#0b0c0e] via-[#0b0c0e]/80 to-transparent w-full lg:w-3/5" />
          </div>

          {/* Hero Content */}
          <div className="relative max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex flex-col justify-end pb-16 lg:pb-20">
            <div className="max-w-2xl space-y-3.5">
              {/* Badge */}
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-red-600/20 text-red-400 border border-red-500/30 text-[11px] font-bold uppercase tracking-wider">
                <span>Phim Tiêu Điểm</span>
              </div>

              {/* Title */}
              <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black text-white tracking-tight leading-none">
                {heroMovie.title}
              </h1>

              {/* Meta */}
              <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm text-zinc-300 font-medium">
                <span className="flex items-center gap-1 text-amber-400 font-bold">
                  <Star className="w-3.5 h-3.5 fill-current" />
                  <span>{heroMovie.rating} / 10</span>
                </span>
                <span>•</span>
                <span>{heroMovie.duration} Phút</span>
                <span>•</span>
                <span className="text-zinc-300">{heroMovie.genres.join(', ')}</span>
                <span>•</span>
                <span className="px-2 py-0.5 rounded bg-white/10 text-white font-mono text-[11px] font-bold">
                  {heroMovie.formats.join(' | ')}
                </span>
              </div>

              {/* Synopsis */}
              <p className="text-xs sm:text-sm text-zinc-300 line-clamp-3 leading-relaxed max-w-xl">
                {heroMovie.synopsis}
              </p>

              {/* Actions */}
              <div className="pt-2 flex flex-wrap items-center gap-3">
                <Link
                  to={`/movies/${heroMovie.id}`}
                  className="flex items-center gap-2 px-6 py-3 rounded-lg font-bold text-xs sm:text-sm bg-red-600 hover:bg-red-500 active:bg-red-700 text-white transition-colors shadow-md shadow-red-950 cursor-pointer"
                >
                  <Ticket className="w-4 h-4" />
                  <span>Đặt Vé Ngay</span>
                </Link>

                <button
                  type="button"
                  onClick={() => setTrailerMovie(heroMovie)}
                  className="flex items-center gap-2 px-5 py-3 rounded-lg font-semibold text-xs sm:text-sm bg-[#1a1d26]/80 hover:bg-[#252a36] text-white border border-white/15 transition-colors cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-white" />
                  <span>Xem Trailer</span>
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ================= GALAXY/CGV STYLE QUICK BOOKING BAR ================= */}
      <QuickBookingBar movies={movies} />

      {/* ================= FILTER & SEARCH BAR ================= */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12 relative z-10">
        <div className="bg-[#12141a] rounded-xl p-3 sm:p-4 border border-white/[0.08] flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
          {/* Segment Control: Now Showing vs Coming Soon */}
          <div className="flex bg-[#1a1d26] p-1 rounded-lg border border-white/[0.06]">
            <button
              type="button"
              onClick={() => setActiveTab('now_showing')}
              className={`px-4 py-2 rounded-md text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                activeTab === 'now_showing'
                  ? 'bg-red-600 text-white shadow'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              Phim Đang Chiếu
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('coming_soon')}
              className={`px-4 py-2 rounded-md text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                activeTab === 'coming_soon'
                  ? 'bg-red-600 text-white shadow'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              Phim Sắp Chiếu
            </button>
          </div>

          {/* Search Box */}
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Tìm theo tên phim..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-[#1a1d26] border border-zinc-700/60 rounded-lg pl-9 pr-3 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-red-600 transition-colors"
            />
          </div>
        </div>

        {/* Genre Tags */}
        <div className="flex items-center gap-1.5 overflow-x-auto py-3 scrollbar-none">
          {allGenres.map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setSelectedGenre(g)}
              className={`px-3 py-1 rounded-md text-xs font-medium whitespace-nowrap transition-colors border cursor-pointer ${
                selectedGenre === g
                  ? 'bg-white text-black border-white font-bold'
                  : 'bg-[#151720] text-zinc-400 border-white/[0.06] hover:text-white hover:border-zinc-600'
              }`}
            >
              {g === 'all' ? 'Tất Cả Thể Loại' : g}
            </button>
          ))}
        </div>
      </section>

      {/* ================= MOVIE LIST GRID ================= */}
      <section id="movies" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-4 bg-red-600 rounded-full" />
            <h2 className="text-lg sm:text-xl font-bold text-white tracking-tight">
              {activeTab === 'now_showing' ? 'Phim Đang Chiếu' : 'Phim Sắp Khởi Chiếu'}
            </h2>
          </div>

          <span className="text-xs text-zinc-500 font-medium">
            {filteredMovies.length} bộ phim
          </span>
        </div>

        {filteredMovies.length === 0 ? (
          <div className="text-center py-16 bg-[#12141a] rounded-xl border border-white/[0.06]">
            <Film className="w-10 h-10 text-zinc-600 mx-auto mb-2" />
            <h3 className="text-sm font-bold text-zinc-300">Không tìm thấy phim phù hợp</h3>
            <p className="text-xs text-zinc-500 mt-1">Vui lòng thử tìm kiếm với từ khóa hoặc thể loại khác.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4 gap-4 sm:gap-6">
            {filteredMovies.map((movie) => (
              <MovieCard
                key={movie.id}
                movie={movie}
                onOpenTrailer={(m) => setTrailerMovie(m)}
              />
            ))}
          </div>
        )}
      </section>

      {/* ================= CINEMA EXPERIENCES HIGHLIGHT ================= */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="bg-[#12141a] rounded-2xl p-6 sm:p-8 border border-white/[0.08]">
          <div className="text-center max-w-xl mx-auto mb-8">
            <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
              Trải Nghiệm Điện Ảnh Tại CINEM
            </h2>
            <p className="text-xs text-zinc-400 mt-1">
              Tiêu chuẩn rạp chiếu quốc tế, công nghệ hình ảnh sắc nét và dịch vụ đặt vé tối ưu
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* Feature 1 */}
            <div className="p-5 rounded-xl bg-[#171922] border border-white/[0.05]">
              <div className="w-10 h-10 rounded-lg bg-red-950/80 text-red-500 flex items-center justify-center font-bold mb-3 border border-red-900/30">
                <Tv className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-white text-sm mb-1">Màn Chiếu IMAX Laser</h3>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Độ tương phản và độ sáng vượt trội, cùng hệ thống âm thanh vòm 12 kênh tái hiện trọn vẹn từng khoảnh khắc phim.
              </p>
            </div>

            {/* Feature 2 */}
            <div className="p-5 rounded-xl bg-[#171922] border border-white/[0.05]">
              <div className="w-10 h-10 rounded-lg bg-amber-950/80 text-amber-500 flex items-center justify-center font-bold mb-3 border border-amber-900/30">
                <Heart className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-white text-sm mb-1">Ghế Đôi Sweetbox</h3>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Vách ngăn riêng tư và nệm êm ái, mang lại trải nghiệm ấm cúng và thoải mái cho các cặp đôi yêu thích điện ảnh.
              </p>
            </div>

            {/* Feature 3 */}
            <div className="p-5 rounded-xl bg-[#171922] border border-white/[0.05]">
              <div className="w-10 h-10 rounded-lg bg-emerald-950/80 text-emerald-500 flex items-center justify-center font-bold mb-3 border border-emerald-900/30">
                <QrCode className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-white text-sm mb-1">Vé Điện Tử & Vào Cửa Tức Thì</h3>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Xuất trình mã QR trực tiếp từ điện thoại tại cổng soát vé, không cần chờ đợi in vé giấy tại quầy.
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
