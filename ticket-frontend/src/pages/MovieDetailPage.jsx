import { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { Star, Clock, Calendar, MapPin, Play, Sparkles, ChevronLeft, Ticket, ShieldCheck, ThumbsUp } from 'lucide-react';
import moviesData from '../mock/movies.json';
import showtimesData from '../mock/showtimes.json';
import TrailerModal from '../components/TrailerModal';

export default function MovieDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const movieId = parseInt(id, 10);

  const movie = moviesData.find((m) => m.id === movieId) || moviesData[0];
  const [selectedDate, setSelectedDate] = useState('2026-10-17');
  const [selectedFormat, setSelectedFormat] = useState('all');
  const [showTrailer, setShowTrailer] = useState(false);

  // Available dates for booking
  const dates = [
    { label: 'Hôm nay', date: '2026-10-17', dayOfWeek: 'Thứ 7' },
    { label: 'Ngày mai', date: '2026-10-18', dayOfWeek: 'Chủ Nhật' },
    { label: '19/10', date: '2026-10-19', dayOfWeek: 'Thứ 2' },
    { label: '20/10', date: '2026-10-20', dayOfWeek: 'Thứ 3' },
  ];

  // Filter showtimes for this movie and selected date
  const movieShowtimes = showtimesData.filter((st) => {
    const matchesMovie = st.movieId === movie.id;
    const matchesDate = st.date === selectedDate;
    const matchesFormat = selectedFormat === 'all' || st.format.includes(selectedFormat);
    return matchesMovie && matchesDate && matchesFormat;
  });

  // Group showtimes by cinema
  const cinemasGrouped = movieShowtimes.reduce((acc, st) => {
    if (!acc[st.cinemaName]) acc[st.cinemaName] = [];
    acc[st.cinemaName].push(st);
    return acc;
  }, {});

  return (
    <div className="min-h-screen pb-20">
      {/* Back Button Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-400 hover:text-white transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Quay lại trang chủ</span>
        </Link>
      </div>

      {/* ================= HERO BACKDROP & MOVIE DETAILS ================= */}
      <section className="relative mt-4">
        {/* Backdrop background */}
        <div className="absolute inset-0 h-96 overflow-hidden opacity-30 pointer-events-none">
          <img
            src={movie.backdropUrl}
            alt={movie.title}
            className="w-full h-full object-cover object-top blur-sm"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/80 to-transparent" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
          <div className="flex flex-col md:flex-row gap-8 items-start">
            {/* Movie Poster */}
            <div className="w-full sm:w-72 md:w-80 flex-shrink-0 mx-auto md:mx-0">
              <div className="relative aspect-[2/3] rounded-2xl overflow-hidden shadow-2xl border border-white/10 group">
                <img
                  src={movie.posterUrl}
                  alt={movie.title}
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => setShowTrailer(true)}
                  className="absolute inset-0 m-auto w-14 h-14 rounded-full bg-rose-600/90 text-white flex items-center justify-center opacity-90 group-hover:opacity-100 group-hover:scale-110 transition-all shadow-xl shadow-rose-600/50"
                  title="Xem Trailer"
                >
                  <Play className="w-6 h-6 ml-0.5 fill-current" />
                </button>
              </div>
            </div>

            {/* Movie Info */}
            <div className="flex-1 space-y-4 text-left">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-3 py-1 rounded-md text-xs font-bold bg-rose-600/20 text-rose-400 border border-rose-500/40">
                  {movie.ageRating}
                </span>
                <span className="px-2.5 py-1 rounded-md text-xs font-semibold bg-slate-800 text-slate-300 border border-white/10">
                  {movie.formats.join(' • ')}
                </span>
                <span className="px-2.5 py-1 rounded-md text-xs font-semibold bg-slate-800 text-slate-300 border border-white/10">
                  {movie.duration} phút
                </span>
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white tracking-tight">
                {movie.title}
              </h1>
              <p className="text-base text-slate-400 font-medium italic">
                {movie.originalTitle}
              </p>

              {/* Rating Card */}
              <div className="inline-flex items-center gap-4 p-3 rounded-xl bg-slate-900/80 border border-white/10">
                <div className="flex items-center gap-1.5 text-amber-400">
                  <Star className="w-5 h-5 fill-amber-400" />
                  <span className="text-xl font-black">{movie.rating}</span>
                  <span className="text-xs text-slate-400">/ 10</span>
                </div>
                <div className="h-6 w-px bg-white/10" />
                <div className="text-xs text-slate-300">
                  <span className="font-bold text-white">{movie.reviewCount.toLocaleString()}</span> lượt đánh giá
                </div>
              </div>

              {/* Meta Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm text-slate-300 pt-2 border-t border-white/5">
                <div>
                  <span className="text-slate-400 block mb-0.5">Thể loại:</span>
                  <span className="font-semibold text-white">{movie.genres.join(', ')}</span>
                </div>
                <div>
                  <span className="text-slate-400 block mb-0.5">Khởi chiếu:</span>
                  <span className="font-semibold text-white">{movie.releaseDate}</span>
                </div>
                <div>
                  <span className="text-slate-400 block mb-0.5">Đạo diễn:</span>
                  <span className="font-semibold text-white">{movie.director}</span>
                </div>
                <div>
                  <span className="text-slate-400 block mb-0.5">Diễn viên chính:</span>
                  <span className="font-semibold text-white">{movie.cast.join(', ')}</span>
                </div>
              </div>

              {/* Synopsis */}
              <div className="pt-2">
                <h3 className="text-xs uppercase tracking-wider text-slate-400 font-bold mb-1.5">Tóm Tắt Nội Dung</h3>
                <p className="text-sm text-slate-300 leading-relaxed">
                  {movie.synopsis}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= AI REVIEW SUMMARY (FEATURE F2) ================= */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12">
        <div className="glass-panel rounded-2xl p-6 border border-purple-500/30 bg-gradient-to-r from-purple-950/30 via-slate-900/60 to-rose-950/20 shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-purple-600 to-rose-500 flex items-center justify-center text-white">
                <Sparkles className="w-4 h-4 animate-spin" style={{ animationDuration: '6s' }} />
              </div>
              <div>
                <h3 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
                  Gemini AI: Tóm Tắt Đánh Giá Đa Chiều
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-500/20 text-purple-300 border border-purple-500/30">
                    Non-Spoiler
                  </span>
                </h3>
                <p className="text-xs text-slate-400">
                  Tổng hợp thông minh từ hơn {movie.reviewCount.toLocaleString()} nhận xét đã xác thực
                </p>
              </div>
            </div>

            <span className="hidden sm:inline-flex text-[11px] font-mono text-purple-400 bg-purple-950/60 px-2.5 py-1 rounded-md border border-purple-800/40">
              Độ chính xác &gt; 90%
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm">
            <div className="p-4 rounded-xl bg-slate-950/70 border border-white/5 space-y-2">
              <div className="font-bold text-emerald-400 flex items-center gap-1.5">
                <ThumbsUp className="w-4 h-4" />
                <span>Điểm Nổi Bật Được Khen Ngợi</span>
              </div>
              <p className="text-slate-300 leading-relaxed">
                Kỹ xảo hình ảnh mãn nhãn, trải nghiệm định dạng IMAX chân thực từng khung hình. Phần âm thanh Dolby Atmos tạo cảm giác rung chuyển chân thực. Diễn xuất xuất sắc, cốt truyện có chiều sâu triết lý.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-950/70 border border-white/5 space-y-2">
              <div className="font-bold text-amber-400 flex items-center gap-1.5">
                <Clock className="w-4 h-4" />
                <span>Lưu Ý Trước Khi Xem</span>
              </div>
              <p className="text-slate-300 leading-relaxed">
                Thời lượng phim khá dài ({movie.duration} phút), nhịp độ nửa đầu phim chú trọng xây dựng bối cảnh chậm rãi. Khuyến khích chọn các hàng ghế VIP trung tâm (D, E, F) để có góc nhìn trọn vẹn nhất.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ================= SHOWTIMES PICKER SECTION ================= */}
      <section id="showtimes" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
              <Calendar className="w-5 h-5 text-rose-500" />
              Lịch Chiếu & Đặt Vé
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Chọn ngày và suất chiếu phù hợp để tiến hành chọn vị trí ghế
            </p>
          </div>
        </div>

        {/* Date Selector Pills */}
        <div className="flex items-center gap-3 overflow-x-auto pb-4 scrollbar-none">
          {dates.map((d) => (
            <button
              key={d.date}
              type="button"
              onClick={() => setSelectedDate(d.date)}
              className={`flex flex-col items-center min-w-[100px] p-3 rounded-2xl border transition-all text-center ${
                selectedDate === d.date
                  ? 'bg-rose-600 text-white border-rose-500 shadow-lg shadow-rose-600/30 scale-105'
                  : 'glass-card text-slate-300 border-white/5 hover:border-white/20'
              }`}
            >
              <span className="text-[11px] font-medium opacity-80">{d.dayOfWeek}</span>
              <span className="text-sm font-bold mt-0.5">{d.label}</span>
            </button>
          ))}
        </div>

        {/* Showtimes List */}
        <div className="mt-6 space-y-4">
          {Object.keys(cinemasGrouped).length === 0 ? (
            <div className="text-center py-12 glass-panel rounded-2xl border border-white/5">
              <p className="text-sm font-semibold text-slate-300">
                Chưa có suất chiếu cho ngày {selectedDate}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Vui lòng chọn ngày "Hôm nay" hoặc "Ngày mai" để xem các suất chiếu đang mở bán.
              </p>
            </div>
          ) : (
            Object.entries(cinemasGrouped).map(([cinemaName, showtimes]) => (
              <div key={cinemaName} className="glass-panel rounded-2xl p-6 border border-white/10">
                <div className="flex items-center gap-2 text-rose-400 font-bold text-base mb-1">
                  <MapPin className="w-4 h-4" />
                  <span>{cinemaName}</span>
                </div>
                <p className="text-xs text-slate-400 mb-4">
                  Phòng chiếu chuẩn quốc tế • Điều hòa 24/7 • Giữ ghế Redis realtime
                </p>

                {/* Showtimes Pills */}
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                  {showtimes.map((st) => (
                    <Link
                      key={st.id}
                      to={`/booking/${st.id}`}
                      className="group p-3 rounded-xl bg-slate-900 border border-white/10 hover:border-rose-500 hover:bg-rose-950/30 active:scale-95 transition-all text-center flex flex-col items-center justify-between shadow-sm"
                    >
                      <span className="text-lg font-black text-white group-hover:text-rose-400 transition-colors">
                        {st.time}
                      </span>
                      <span className="text-[11px] text-slate-400 font-medium mt-0.5">
                        {st.format}
                      </span>
                      <span className="mt-2 text-[10px] font-semibold text-rose-300/80 bg-rose-500/10 px-2 py-0.5 rounded">
                        Từ {(st.priceStandard / 1000).toFixed(0)}k
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Trailer Modal */}
      <TrailerModal movie={showTrailer ? movie : null} onClose={() => setShowTrailer(false)} />
    </div>
  );
}
