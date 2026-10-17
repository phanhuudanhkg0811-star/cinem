import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Film, MapPin, Calendar, Clock, Ticket, ArrowRight } from 'lucide-react';
import showtimesData from '../../mock/showtimes.json';

export default function QuickBookingBar({ movies }) {
  const navigate = useNavigate();

  const [selectedMovieId, setSelectedMovieId] = useState('');
  const [selectedCinema, setSelectedCinema] = useState('');
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedShowtimeId, setSelectedShowtimeId] = useState('');

  // 1. Phim đang chiếu
  const availableMovies = useMemo(() => {
    return movies.filter((m) => m.status === 'now_showing');
  }, [movies]);

  // 2. Rạp chiếu phim đã chọn
  const availableCinemas = useMemo(() => {
    if (!selectedMovieId) return [];
    const movieIdNum = parseInt(selectedMovieId, 10);
    const cinemas = showtimesData
      .filter((st) => st.movieId === movieIdNum)
      .map((st) => st.cinemaName);
    return Array.from(new Set(cinemas));
  }, [selectedMovieId]);

  // 3. Ngày chiếu
  const availableDates = useMemo(() => {
    if (!selectedMovieId || !selectedCinema) return [];
    const movieIdNum = parseInt(selectedMovieId, 10);
    const dates = showtimesData
      .filter((st) => st.movieId === movieIdNum && st.cinemaName === selectedCinema)
      .map((st) => st.date);
    return Array.from(new Set(dates));
  }, [selectedMovieId, selectedCinema]);

  // 4. Suất chiếu
  const availableShowtimes = useMemo(() => {
    if (!selectedMovieId || !selectedCinema || !selectedDate) return [];
    const movieIdNum = parseInt(selectedMovieId, 10);
    return showtimesData.filter(
      (st) =>
        st.movieId === movieIdNum &&
        st.cinemaName === selectedCinema &&
        st.date === selectedDate
    );
  }, [selectedMovieId, selectedCinema, selectedDate]);

  // Cascading handlers
  const handleMovieChange = (e) => {
    setSelectedMovieId(e.target.value);
    setSelectedCinema('');
    setSelectedDate('');
    setSelectedShowtimeId('');
  };

  const handleCinemaChange = (e) => {
    setSelectedCinema(e.target.value);
    setSelectedDate('');
    setSelectedShowtimeId('');
  };

  const handleDateChange = (e) => {
    setSelectedDate(e.target.value);
    setSelectedShowtimeId('');
  };

  const handleProceedBooking = () => {
    if (selectedShowtimeId) {
      navigate(`/booking/${selectedShowtimeId}`);
    }
  };

  const isReady = Boolean(selectedShowtimeId);

  const formatDateLabel = (dateStr) => {
    if (dateStr === '2026-10-17') return 'Hôm nay (17/10)';
    if (dateStr === '2026-10-18') return 'Ngày mai (18/10)';
    return dateStr;
  };

  return (
    <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-10 sm:-mt-12 z-20">
      <div className="bg-white border border-gray-200/90 rounded-2xl p-4 sm:p-6 shadow-xl shadow-gray-400/20">
        {/* Header Bar */}
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-4 bg-[#034ea2] rounded-full" />
            <h3 className="text-xs sm:text-sm font-bold text-[#034ea2] tracking-wider uppercase flex items-center gap-1.5">
              <span>MUA VÉ NHANH</span>
            </h3>
          </div>
          <span className="text-xs text-gray-400 hidden sm:inline">
            Chọn phim và suất chiếu để đến thẳng bước chọn ghế
          </span>
        </div>

        {/* 4 Select Steps & Action Button */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4 items-end">
          {/* Step 1: Chọn Phim */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-bold text-gray-600 flex items-center gap-1 uppercase tracking-tight">
              <Film className="w-3.5 h-3.5 text-[#f26b38]" />
              <span>1. Chọn Phim</span>
            </label>
            <select
              value={selectedMovieId}
              onChange={handleMovieChange}
              className="w-full bg-gray-50/80 border border-gray-300 focus:border-[#f26b38] focus:bg-white text-gray-800 rounded-lg px-3 py-2.5 text-xs font-semibold focus:outline-none transition-colors cursor-pointer"
            >
              <option value="">-- Chọn phim --</option>
              {availableMovies.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.title}
                </option>
              ))}
            </select>
          </div>

          {/* Step 2: Chọn Rạp */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-bold text-gray-600 flex items-center gap-1 uppercase tracking-tight">
              <MapPin className="w-3.5 h-3.5 text-[#f26b38]" />
              <span>2. Chọn Rạp</span>
            </label>
            <select
              value={selectedCinema}
              onChange={handleCinemaChange}
              disabled={!selectedMovieId}
              className="w-full bg-gray-50/80 border border-gray-300 focus:border-[#f26b38] focus:bg-white text-gray-800 rounded-lg px-3 py-2.5 text-xs font-semibold focus:outline-none transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <option value="">-- Chọn rạp --</option>
              {availableCinemas.map((cinema) => (
                <option key={cinema} value={cinema}>
                  {cinema}
                </option>
              ))}
            </select>
          </div>

          {/* Step 3: Chọn Ngày */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-bold text-gray-600 flex items-center gap-1 uppercase tracking-tight">
              <Calendar className="w-3.5 h-3.5 text-[#f26b38]" />
              <span>3. Chọn Ngày</span>
            </label>
            <select
              value={selectedDate}
              onChange={handleDateChange}
              disabled={!selectedCinema}
              className="w-full bg-gray-50/80 border border-gray-300 focus:border-[#f26b38] focus:bg-white text-gray-800 rounded-lg px-3 py-2.5 text-xs font-semibold focus:outline-none transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <option value="">-- Chọn ngày --</option>
              {availableDates.map((date) => (
                <option key={date} value={date}>
                  {formatDateLabel(date)}
                </option>
              ))}
            </select>
          </div>

          {/* Step 4: Chọn Suất */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-bold text-gray-600 flex items-center gap-1 uppercase tracking-tight">
              <Clock className="w-3.5 h-3.5 text-[#f26b38]" />
              <span>4. Chọn Suất</span>
            </label>
            <select
              value={selectedShowtimeId}
              onChange={(e) => setSelectedShowtimeId(e.target.value)}
              disabled={!selectedDate}
              className="w-full bg-gray-50/80 border border-gray-300 focus:border-[#f26b38] focus:bg-white text-gray-800 rounded-lg px-3 py-2.5 text-xs font-semibold focus:outline-none transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <option value="">-- Chọn suất chiếu --</option>
              {availableShowtimes.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.startTime} ({st.format} - {st.roomName})
                </option>
              ))}
            </select>
          </div>

          {/* Step 5: Nút Mua Vé Nhanh Chuẩn Galaxy */}
          <div>
            <button
              type="button"
              onClick={handleProceedBooking}
              disabled={!isReady}
              className={`w-full py-2.5 px-4 rounded-lg font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer ${
                isReady
                  ? 'bg-[#f26b38] hover:bg-[#d9531e] text-white shadow-md shadow-orange-500/25 active:scale-95'
                  : 'bg-gray-200 text-gray-400 cursor-not-allowed'
              }`}
            >
              <Ticket className="w-4 h-4" />
              <span>MUA VÉ NHANH</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
