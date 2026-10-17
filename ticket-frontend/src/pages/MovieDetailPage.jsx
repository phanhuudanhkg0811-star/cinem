import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Star, Clock, Calendar, MapPin, Play, ChevronLeft, ThumbsUp, AlertCircle, Ticket } from 'lucide-react';
import movieService from '../services/movieService';
import TrailerModal from '../components/TrailerModal';

export default function MovieDetailPage() {
  const { id } = useParams();
  const [movie, setMovie] = useState(null);
  const [showtimes, setShowtimes] = useState([]);
  const [selectedDate, setSelectedDate] = useState('2026-10-17');
  const [showTrailer, setShowTrailer] = useState(false);

  // Available dates for booking
  const dates = [
    { label: 'Hôm nay', date: '2026-10-17', dayOfWeek: 'Thứ 7' },
    { label: 'Ngày mai', date: '2026-10-18', dayOfWeek: 'Chủ Nhật' },
    { label: '19/10', date: '2026-10-19', dayOfWeek: 'Thứ 2' },
    { label: '20/10', date: '2026-10-20', dayOfWeek: 'Thứ 3' },
  ];

  useEffect(() => {
    async function loadMovieAndShowtimes() {
      const m = await movieService.getMovieById(id);
      setMovie(m);
      if (m) {
        const sts = await movieService.getShowtimesByMovie(m.id, selectedDate);
        setShowtimes(sts);
      }
    }
    loadMovieAndShowtimes();
  }, [id, selectedDate]);

  if (!movie) {
    return (
      <div className="min-h-screen flex items-center justify-center text-gray-500 bg-[#fdfdfd]">
        Đang tải thông tin phim...
      </div>
    );
  }

  // Group showtimes by cinema
  const cinemasGrouped = showtimes.reduce((acc, st) => {
    if (!acc[st.cinemaName]) acc[st.cinemaName] = [];
    acc[st.cinemaName].push(st);
    return acc;
  }, {});

  const getAgeRatingBadge = (rating) => {
    switch (rating) {
      case 'T18':
      case 'C18':
        return 'bg-red-600 text-white';
      case 'T16':
      case 'C16':
        return 'bg-[#f26b38] text-white';
      case 'T13':
      case 'C13':
        return 'bg-amber-500 text-white';
      case 'P':
      default:
        return 'bg-emerald-600 text-white';
    }
  };

  return (
    <div className="min-h-screen bg-[#fdfdfd] pb-20 text-[#333333]">
      {/* Back Button Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-500 hover:text-[#f26b38] transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Quay lại trang chủ</span>
        </Link>
      </div>

      {/* ================= HERO BACKDROP & MOVIE DETAILS ================= */}
      <section className="relative mt-2">
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4">
          <div className="bg-white rounded-2xl border border-gray-200/90 shadow-sm p-6 sm:p-8 flex flex-col md:flex-row gap-8 items-start">
            {/* Movie Poster */}
            <div className="w-full sm:w-72 md:w-80 shrink-0 mx-auto md:mx-0">
              <div className="relative aspect-[2/3] rounded-xl overflow-hidden shadow-lg border border-gray-100 group">
                <img
                  src={movie.posterUrl}
                  alt={movie.title}
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => setShowTrailer(true)}
                  className="absolute inset-0 m-auto w-14 h-14 rounded-full bg-[#f26b38] text-white flex items-center justify-center opacity-90 group-hover:opacity-100 group-hover:scale-110 transition-all shadow-xl shadow-orange-500/40 cursor-pointer"
                  title="Xem Trailer"
                >
                  <Play className="w-6 h-6 ml-0.5 fill-current" />
                </button>
              </div>
            </div>

            {/* Movie Info */}
            <div className="flex-1 space-y-4 text-left">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`px-2.5 py-0.5 rounded text-xs font-bold ${getAgeRatingBadge(movie.ageRating)}`}>
                  {movie.ageRating}
                </span>
                <span className="px-2.5 py-0.5 rounded text-xs font-bold bg-blue-50 text-[#034ea2] border border-blue-200">
                  {movie.formats.join(' • ')}
                </span>
                <span className="px-2.5 py-0.5 rounded text-xs font-semibold bg-gray-100 text-gray-700">
                  {movie.duration} phút
                </span>
              </div>

              <div>
                <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-[#333333] uppercase tracking-tight">
                  {movie.title}
                </h1>
                <p className="text-sm text-gray-400 font-medium italic mt-0.5">
                  {movie.originalTitle}
                </p>
              </div>

              {/* Rating Card */}
              <div className="inline-flex items-center gap-4 p-3 rounded-xl bg-orange-50/70 border border-orange-200">
                <div className="flex items-center gap-1.5 text-[#f26b38]">
                  <Star className="w-5 h-5 fill-current" />
                  <span className="text-xl font-black">{movie.rating}</span>
                  <span className="text-xs text-gray-500">/ 10</span>
                </div>
                <div className="h-6 w-px bg-orange-200" />
                <div className="text-xs text-gray-600">
                  <span className="font-bold text-gray-900">{movie.reviewCount?.toLocaleString() || 1200}</span> lượt đánh giá
                </div>
              </div>

              {/* Meta Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm text-gray-600 pt-3 border-t border-gray-100">
                <div>
                  <span className="text-gray-400 block mb-0.5">Thể loại:</span>
                  <span className="font-bold text-gray-800">{movie.genres.join(', ')}</span>
                </div>
                <div>
                  <span className="text-gray-400 block mb-0.5">Khởi chiếu:</span>
                  <span className="font-bold text-gray-800">{movie.releaseDate}</span>
                </div>
                <div>
                  <span className="text-gray-400 block mb-0.5">Đạo diễn:</span>
                  <span className="font-bold text-gray-800">{movie.director}</span>
                </div>
                <div>
                  <span className="text-gray-400 block mb-0.5">Diễn viên chính:</span>
                  <span className="font-bold text-gray-800">{movie.cast.join(', ')}</span>
                </div>
              </div>

              {/* Synopsis */}
              <div className="pt-2">
                <h3 className="text-xs uppercase tracking-wider text-gray-400 font-bold mb-1.5">
                  Nội Dung Phim
                </h3>
                <p className="text-sm text-gray-700 leading-relaxed">
                  {movie.synopsis}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= SHOWTIMES PICKER SECTION (GALAXY STYLE) ================= */}
      <section id="showtimes" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-10">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-3">
            <span className="w-1.5 h-6 bg-[#034ea2] rounded-xs" />
            <h2 className="text-xl sm:text-2xl font-black uppercase tracking-wide text-[#333333]">
              Lịch Chiếu Phim
            </h2>
          </div>
        </div>

        {/* Date Selector Pills */}
        <div className="flex items-center gap-3 overflow-x-auto pb-3">
          {dates.map((d) => (
            <button
              key={d.date}
              type="button"
              onClick={() => setSelectedDate(d.date)}
              className={`flex flex-col items-center min-w-[110px] py-3 px-4 rounded-xl border transition-all text-center cursor-pointer ${
                selectedDate === d.date
                  ? 'bg-[#034ea2] text-white border-[#034ea2] shadow-md'
                  : 'bg-white text-gray-700 border-gray-200 hover:border-[#034ea2]'
              }`}
            >
              <span className="text-[11px] font-semibold opacity-90">{d.dayOfWeek}</span>
              <span className="text-sm font-bold mt-0.5">{d.label}</span>
            </button>
          ))}
        </div>

        {/* Showtimes List */}
        <div className="mt-6 space-y-4">
          {Object.keys(cinemasGrouped).length === 0 ? (
            <div className="text-center py-12 bg-white rounded-xl border border-gray-200">
              <p className="text-sm font-bold text-gray-700">
                Chưa có suất chiếu cho ngày {selectedDate}
              </p>
              <p className="text-xs text-gray-500 mt-1">
                Vui lòng chọn ngày khác để xem các suất chiếu đang mở bán.
              </p>
            </div>
          ) : (
            Object.entries(cinemasGrouped).map(([cinemaName, sts]) => (
              <div key={cinemaName} className="bg-white rounded-xl p-5 border border-gray-200 shadow-xs">
                <div className="flex items-center gap-2 text-[#034ea2] font-black text-base mb-1">
                  <MapPin className="w-4 h-4 text-[#f26b38]" />
                  <span>{cinemaName}</span>
                </div>
                <p className="text-xs text-gray-500 mb-4">
                  Phòng chiếu chuẩn quốc tế • Giữ chỗ tức thì 5 phút • Vào rạp bằng mã QR
                </p>

                {/* Showtimes Pills */}
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                  {sts.map((st) => (
                    <Link
                      key={st.id}
                      to={`/booking/${st.id}`}
                      className="group p-3 rounded-lg bg-gray-50 border border-gray-200 hover:border-[#f26b38] hover:bg-orange-50 active:scale-95 transition-all text-center flex flex-col items-center justify-between cursor-pointer"
                    >
                      <span className="text-lg font-black text-[#333333] group-hover:text-[#f26b38] transition-colors">
                        {st.time}
                      </span>
                      <span className="text-[11px] text-gray-500 font-semibold mt-0.5">
                        {st.format}
                      </span>
                      <span className="mt-2 text-[10px] font-bold text-[#f26b38] bg-orange-100/70 px-2 py-0.5 rounded">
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
