import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { Film, Search, Play, Ticket, Star, ChevronLeft, ChevronRight, Gift, Newspaper, Sparkles } from 'lucide-react';
import movieService from '../services/movieService';
import MovieCard from '../components/MovieCard';
import TrailerModal from '../components/TrailerModal';
import QuickBookingBar from '../components/home/QuickBookingBar';
import FilmStripTimeline from '../components/cinema/FilmStripTimeline';

export default function HomePage() {
  const [movies, setMovies] = useState([]);
  const [activeTab, setActiveTab] = useState('now_showing');
  const [selectedGenre, setSelectedGenre] = useState('all');
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [trailerMovie, setTrailerMovie] = useState(null);
  const [currentBannerIndex, setCurrentBannerIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [timerKey, setTimerKey] = useState(0);

  useEffect(() => {
    async function fetchMovies() {
      setLoading(true);
      try {
        const data = await movieService.getMovies();
        setMovies(data);
      } finally {
        setLoading(false);
      }
    }
    fetchMovies();
  }, []);

  // Featured movies for banner carousel
  const bannerMovies = movies.filter((m) => m.backdropUrl) || [];

  // Auto rotate banner every 8 seconds, resets when user interacts
  useEffect(() => {
    if (bannerMovies.length <= 1) return;
    const interval = setInterval(() => {
      setDirection(1);
      setCurrentBannerIndex((prev) => (prev + 1) % bannerMovies.length);
    }, 8000);
    return () => clearInterval(interval);
  }, [bannerMovies.length, timerKey]);

  const activeBannerMovie = bannerMovies[currentBannerIndex] || movies[0] || null;

  const nextBanner = () => {
    if (bannerMovies.length > 0) {
      setDirection(1);
      setCurrentBannerIndex((prev) => (prev + 1) % bannerMovies.length);
      setTimerKey((k) => k + 1); // Reset timer và đếm lại 8s
    }
  };

  const prevBanner = () => {
    if (bannerMovies.length > 0) {
      setDirection(-1);
      setCurrentBannerIndex((prev) => (prev - 1 + bannerMovies.length) % bannerMovies.length);
      setTimerKey((k) => k + 1); // Reset timer và đếm lại 8s
    }
  };

  const selectBanner = (idx) => {
    if (idx === currentBannerIndex) return;
    setDirection(idx > currentBannerIndex ? 1 : -1);
    setCurrentBannerIndex(idx);
    setTimerKey((k) => k + 1); // Reset timer và đếm lại 8s
  };

  // Directional slide variants for page-drag transition
  const bannerSlideVariants = {
    enter: (dir) => ({
      x: dir > 0 ? '100%' : '-100%',
      opacity: 0.6,
      scale: 0.98,
    }),
    center: {
      x: 0,
      opacity: 1,
      scale: 1,
      transition: {
        x: { type: 'spring', stiffness: 260, damping: 28 },
        opacity: { duration: 0.4 },
        scale: { duration: 0.45 },
      },
    },
    exit: (dir) => ({
      x: dir > 0 ? '-100%' : '100%',
      opacity: 0.4,
      scale: 0.98,
      transition: {
        x: { type: 'spring', stiffness: 260, damping: 28 },
        opacity: { duration: 0.35 },
      },
    }),
  };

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

  // Mock CINEM Promotions
  const promotions = [
    {
      id: 1,
      title: 'Happy Day - Thứ 3 Vui Vẻ Vé Chỉ Từ 50K',
      description: 'Áp dụng cho mọi khách hàng xem phim vào ngày Thứ Ba hàng tuần tại toàn bộ cụm rạp CINEM.',
      imageUrl: 'https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?q=80&w=600&auto=format&fit=crop',
      badge: 'Thứ 3 Hàng Tuần',
    },
    {
      id: 2,
      title: 'Ngày Hội Thành Viên CINEM Star - Tích Điểm X2',
      description: 'Nhân đôi điểm thưởng Star Rewards cho toàn bộ giao dịch mua vé và combo bắp nước trực tuyến.',
      imageUrl: 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?q=80&w=600&auto=format&fit=crop',
      badge: 'Ưu Đãi Star',
    },
    {
      id: 3,
      title: 'Ưu Đãi Học Sinh - Sinh Viên & U22 Giá 45K',
      description: 'Đồng giá vé 45.000 VNĐ cho khán giả dưới 22 tuổi xuất trình thẻ HSSV hoặc CCCD tại quầy.',
      imageUrl: 'https://images.unsplash.com/photo-1574267432553-4b4628081c31?q=80&w=600&auto=format&fit=crop',
      badge: 'U22 Giá Tốt',
    },
  ];

  // Mock CINEM Cinema Blog / News
  const movieNews = [
    {
      id: 1,
      title: 'Giải mã sức hút khổng lồ của siêu bom tấn phòng vé tháng này',
      date: '17/10/2026',
      readTime: '4 phút đọc',
      imageUrl: 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?q=80&w=600&auto=format&fit=crop',
    },
    {
      id: 2,
      title: 'Top 5 tựa phim rạp đáng thưởng thức nhất cùng gia đình và bạn bè',
      date: '16/10/2026',
      readTime: '3 phút đọc',
      imageUrl: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?q=80&w=600&auto=format&fit=crop',
    },
    {
      id: 3,
      title: 'Trải nghiệm chuẩn điện ảnh IMAX Laser đỉnh cao tại CINEM',
      date: '15/10/2026',
      readTime: '5 phút đọc',
      imageUrl: 'https://images.unsplash.com/photo-1485846234645-a62644f84728?q=80&w=600&auto=format&fit=crop',
    },
  ];

  return (
    <div className="min-h-screen bg-[#fdfdfd] text-[#333333]">
      {/* ================= HERO BANNER CAROUSEL (PAGE SLIDE & DRAG TRANSITION) ================= */}
      {activeBannerMovie && (
        <section className="relative w-full bg-black overflow-hidden select-none">
          <div className="relative w-full h-[400px] sm:h-[480px] lg:h-[540px]">
            {/* Banner Background Image with Directional Slide & Drag */}
            <AnimatePresence initial={false} custom={direction} mode="popLayout">
              <motion.div
                key={activeBannerMovie.id}
                custom={direction}
                variants={bannerSlideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                drag="x"
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.2}
                onDragEnd={(e, { offset, velocity }) => {
                  const swipe = Math.abs(offset.x) * velocity.x;
                  if (swipe < -100 || offset.x < -60) {
                    nextBanner();
                  } else if (swipe > 100 || offset.x > 60) {
                    prevBanner();
                  }
                }}
                className="absolute inset-0 cursor-grab active:cursor-grabbing"
              >
                <img
                  src={activeBannerMovie.backdropUrl}
                  alt={activeBannerMovie.title}
                  className="w-full h-full object-cover object-center pointer-events-none"
                />

                {/* Gradient Overlays (Clean Cinema Contrast) */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/30 pointer-events-none" />
                <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/55 to-transparent w-full md:w-3/5 pointer-events-none" />

                {/* Hero Text Information with Parallax Motion */}
                <div className="absolute inset-0 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col justify-end pb-16 sm:pb-20 pointer-events-none">
                  <div className="max-w-xl space-y-3 pointer-events-auto">
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#f26b38] text-white text-xs font-black uppercase tracking-wider marquee-glow-badge border border-orange-300">
                      <Sparkles className="w-3.5 h-3.5 text-yellow-200 animate-spin" style={{ animationDuration: '4s' }} />
                      <span>Phim Nổi Bật CINEM</span>
                    </div>

                    <h1 className="text-2xl sm:text-4xl lg:text-5xl font-black text-white uppercase tracking-tight drop-shadow-md">
                      {activeBannerMovie.title}
                    </h1>

                    <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm text-gray-200 font-medium">
                      <span className="flex items-center gap-1 text-[#f26b38] font-bold">
                        <Star className="w-4 h-4 fill-[#f26b38]" />
                        <span className="text-white">{activeBannerMovie.rating} / 10</span>
                      </span>
                      <span>•</span>
                      <span>{activeBannerMovie.duration} Phút</span>
                      <span>•</span>
                      <span>{activeBannerMovie.genres.join(', ')}</span>
                      <span>•</span>
                      <span className="px-2 py-0.5 rounded bg-white/20 text-white font-mono text-xs font-bold">
                        {activeBannerMovie.formats.join(' | ')}
                      </span>
                    </div>

                    <p className="text-xs sm:text-sm text-gray-300 line-clamp-2 leading-relaxed max-w-lg">
                      {activeBannerMovie.synopsis}
                    </p>

                    <div className="pt-2 flex flex-wrap items-center gap-3">
                      <Link
                        to={`/movies/${activeBannerMovie.id}`}
                        className="flex items-center gap-2 px-6 py-2.5 rounded-lg font-bold text-xs sm:text-sm bg-[#f26b38] hover:bg-[#d9531e] text-white transition-all shadow-md shadow-orange-500/30 cursor-pointer uppercase tracking-wider"
                      >
                        <Ticket className="w-4 h-4" />
                        <span>Mua Vé Ngay</span>
                      </Link>

                      <button
                        type="button"
                        onClick={() => setTrailerMovie(activeBannerMovie)}
                        className="flex items-center gap-2 px-5 py-2.5 rounded-lg font-bold text-xs sm:text-sm bg-white/10 hover:bg-white/20 text-white border border-white/30 backdrop-blur-xs transition-colors cursor-pointer"
                      >
                        <Play className="w-4 h-4 fill-white" />
                        <span>Xem Trailer</span>
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>

            {/* Slider Navigation Buttons */}
            {bannerMovies.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={prevBanner}
                  className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/40 hover:bg-black/75 text-white flex items-center justify-center transition-all cursor-pointer backdrop-blur-xs z-20 shadow-lg"
                  title="Banner trước (Kéo trái/phải)"
                >
                  <ChevronLeft className="w-6 h-6" />
                </button>
                <button
                  type="button"
                  onClick={nextBanner}
                  className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/40 hover:bg-black/75 text-white flex items-center justify-center transition-all cursor-pointer backdrop-blur-xs z-20 shadow-lg"
                  title="Banner kế tiếp (Kéo trái/phải)"
                >
                  <ChevronRight className="w-6 h-6" />
                </button>

                {/* Dots indicator */}
                <div className="absolute bottom-5 left-1/2 -translate-x-1/2 flex items-center gap-2 z-20">
                  {bannerMovies.map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => selectBanner(idx)}
                      className={`h-2 rounded-full transition-all cursor-pointer ${
                        currentBannerIndex === idx
                          ? 'w-8 bg-[#f26b38]'
                          : 'w-2 bg-white/50 hover:bg-white'
                      }`}
                      title={`Xem banner ${idx + 1}`}
                    />
                  ))}
                </div>

                {/* Thanh tiến trình tự động chuyển slide (Reset khi người dùng tương tác) */}
                <motion.div
                  key={`progress-${currentBannerIndex}-${timerKey}`}
                  initial={{ width: '0%' }}
                  animate={{ width: '100%' }}
                  transition={{ duration: 8, ease: 'linear' }}
                  className="h-1 bg-gradient-to-r from-[#034ea2] via-[#f26b38] to-amber-400 absolute bottom-0 left-0 z-20 pointer-events-none"
                />
              </>
            )}
          </div>
        </section>
      )}

      {/* ================= GALAXY QUICK BOOKING BAR ================= */}
      <QuickBookingBar movies={movies} />

      {/* ================= MOVIE LIST SECTION ================= */}
      <section id="movies" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-14 sm:mt-16">
        {/* Galaxy Section Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between pb-4 border-b border-gray-200 gap-4">
          <div className="flex items-center gap-3">
            <span className="w-1.5 h-7 bg-[#034ea2] rounded-xs" />
            <div className="flex items-center gap-6">
              <button
                type="button"
                onClick={() => setActiveTab('now_showing')}
                className={`text-lg sm:text-2xl font-black uppercase tracking-wide transition-colors cursor-pointer ${
                  activeTab === 'now_showing'
                    ? 'text-[#034ea2] border-b-2 border-[#034ea2] pb-1'
                    : 'text-gray-400 hover:text-gray-700'
                }`}
              >
                Phim Đang Chiếu
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('coming_soon')}
                className={`text-lg sm:text-2xl font-black uppercase tracking-wide transition-colors cursor-pointer ${
                  activeTab === 'coming_soon'
                    ? 'text-[#034ea2] border-b-2 border-[#034ea2] pb-1'
                    : 'text-gray-400 hover:text-gray-700'
                }`}
              >
                Phim Sắp Chiếu
              </button>
            </div>
          </div>

          {/* Search Box */}
          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Tìm kiếm tên phim..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-gray-50 border border-gray-200 focus:border-[#f26b38] focus:bg-white text-xs text-gray-800 rounded-full pl-9 pr-4 py-2 font-medium focus:outline-none transition-colors"
            />
          </div>
        </div>

        {/* Genre Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto py-4 no-scrollbar">
          {allGenres.map((genre) => (
            <button
              key={genre}
              type="button"
              onClick={() => setSelectedGenre(genre)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider whitespace-nowrap transition-all cursor-pointer ${
                selectedGenre === genre
                  ? 'bg-[#034ea2] text-white shadow-sm'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {genre === 'all' ? 'Tất Cả Thể Loại' : genre}
            </button>
          ))}
        </div>

        {/* Movies Grid with Smooth Animated Transitions */}
        {filteredMovies.length === 0 ? (
          <div className="text-center py-20 bg-gray-50 rounded-2xl border border-gray-100 my-6">
            <Film className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <h3 className="text-base font-bold text-gray-700">Không tìm thấy phim phù hợp</h3>
            <p className="text-xs text-gray-500 mt-1">
              Vui lòng thử chọn thể loại khác hoặc từ khóa tìm kiếm khác.
            </p>
          </div>
        ) : (
          <motion.div
            layout
            className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6 mt-6"
          >
            <AnimatePresence mode="popLayout">
              {filteredMovies.map((movie) => (
                <motion.div
                  layout
                  key={movie.id}
                  initial={{ opacity: 0, scale: 0.9, y: 15 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.9, y: -10 }}
                  transition={{ duration: 0.35, ease: 'easeOut' }}
                >
                  <MovieCard
                    movie={movie}
                    onOpenTrailer={(m) => setTrailerMovie(m)}
                  />
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        )}
      </section>

      {/* ================= CINEMA-NATIVE FILM STRIP TIMELINE ================= */}
      <FilmStripTimeline movies={movies} />

      {/* ================= GALAXY PROMOTIONS SECTION ================= */}
      <section id="promotions" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-16 sm:mt-20">
        <div className="flex items-center justify-between pb-4 border-b border-gray-200">
          <div className="flex items-center gap-3">
            <span className="w-1.5 h-7 bg-[#034ea2] rounded-xs" />
            <h2 className="text-xl sm:text-2xl font-black uppercase tracking-wide text-[#333333]">
              Tin Khuyến Mãi
            </h2>
          </div>
          <span className="text-xs font-bold text-[#f26b38] hover:underline cursor-pointer">
            Xem Tất Cả Khuyến Mãi &rarr;
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-6">
          {promotions.map((promo) => (
            <div
              key={promo.id}
              className="group bg-white rounded-xl border border-gray-100 overflow-hidden shadow-xs hover:shadow-lg transition-all duration-300"
            >
              <div className="relative aspect-[16/9] overflow-hidden bg-gray-100">
                <img
                  src={promo.imageUrl}
                  alt={promo.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded bg-[#f26b38] text-white text-[11px] font-black uppercase shadow-xs">
                  {promo.badge}
                </span>
              </div>
              <div className="p-4 space-y-2">
                <h3 className="font-bold text-sm sm:text-base text-gray-800 group-hover:text-[#f26b38] transition-colors line-clamp-1">
                  {promo.title}
                </h3>
                <p className="text-xs text-gray-500 line-clamp-2 leading-relaxed">
                  {promo.description}
                </p>
                <div className="pt-2">
                  <span className="text-xs font-bold text-[#034ea2] group-hover:text-[#f26b38] flex items-center gap-1">
                    <span>Xem chi tiết ưu đãi</span>
                    <span>&rarr;</span>
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ================= GALAXY MOVIE BLOG & NEWS ================= */}
      <section id="blog" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-16 sm:mt-20 mb-16">
        <div className="flex items-center justify-between pb-4 border-b border-gray-200">
          <div className="flex items-center gap-3">
            <span className="w-1.5 h-7 bg-[#034ea2] rounded-xs" />
            <h2 className="text-xl sm:text-2xl font-black uppercase tracking-wide text-[#333333]">
              Góc Điện Ảnh
            </h2>
          </div>
          <span className="text-xs font-bold text-[#f26b38] hover:underline cursor-pointer">
            Xem Tất Cả Bài Viết &rarr;
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-6">
          {movieNews.map((news) => (
            <div
              key={news.id}
              className="group bg-white rounded-xl border border-gray-100 overflow-hidden shadow-xs hover:shadow-lg transition-all duration-300"
            >
              <div className="relative aspect-[16/9] overflow-hidden bg-gray-100">
                <img
                  src={news.imageUrl}
                  alt={news.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
              </div>
              <div className="p-4 space-y-2">
                <div className="flex items-center gap-2 text-[11px] text-gray-400 font-medium">
                  <span>{news.date}</span>
                  <span>•</span>
                  <span>{news.readTime}</span>
                </div>
                <h3 className="font-bold text-sm sm:text-base text-gray-800 group-hover:text-[#034ea2] transition-colors line-clamp-2 leading-snug">
                  {news.title}
                </h3>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Trailer Modal */}
      {trailerMovie && (
        <TrailerModal
          movie={trailerMovie}
          onClose={() => setTrailerMovie(null)}
        />
      )}
    </div>
  );
}
