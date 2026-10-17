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
    <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-8 sm:-mt-10 z-20">
      <div className="bg-[#13151b] border border-white/[0.08] rounded-2xl p-4 sm:p-5 shadow-2xl shadow-black/90">
        {/* Header Bar */}
        <div className="flex items-center justify-between mb-3.5 pb-2.5 border-b border-white/[0.06]">
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-4 bg-red-600 rounded-full" />
            <h3 className="text-xs font-bold text-white tracking-wider uppercase flex items-center gap-1.5">
              <span>MUA VÉ NHANH</span>
            </h3>
          </div>
          <span className="text-[11px] text-zinc-400 hidden sm:inline">
            Chọn phim và suất chiếu để đến thẳng phòng vé
          </span>
        </div>

        {/* 4 Select Steps & Action Button */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {/* Step 1: Chọn Phim */}
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-zinc-400 flex items-center gap-1">
              <Film className="w-3 h-3 text-red-500" />
              <span>1. Chọn Phim</span>
            </label>
            <select
              value={selectedMovieId}
              onChange={handleMovieChange}
              className="w-full bg-[#1b1e28] border border-zinc-700/60 focus:border-red-600 text-white rounded-lg px-3 py-2 text-xs font-medium focus:outline-none transition-colors cursor-pointer"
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
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-zinc-400 flex items-center gap-1">
              <MapPin className="w-3 h-3 text-red-500" />
              <span>2. Chọn Rạp</span>
            </label>
            <select
              value={selectedCinema}
              onChange={handleCinemaChange}
              disabled={!selectedMovieId}
              className="w-full bg-[#1b1e28] border border-zinc-700/60 focus:border-red-600 text-white rounded-lg px-3 py-2 text-xs font-medium focus:outline-none transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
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
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-zinc-400 flex items-center gap-1">
              <Calendar className="w-3 h-3 text-red-500" />
              <span>3. Chọn Ngày</span>
            </label>
            <select
              value={selectedDate}
              onChange={handleDateChange}
              disabled={!selectedCinema}
              className="w-full bg-[#1b1e28] border border-zinc-700/60 focus:border-red-600 text-white rounded-lg px-3 py-2 text-xs font-medium focus:outline-none transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <option value="">-- Chọn ngày --</option>
              {availableDates.map((d) => (
                <option key={d} value={d}>
                  {formatDateLabel(d)}
                </option>
              ))}
            </select>
          </div>

          {/* Step 4: Chọn Suất */}
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-zinc-400 flex items-center gap-1">
              <Clock className="w-3 h-3 text-red-500" />
              <span>4. Suất Chiếu</span>
            </label>
            <select
              value={selectedShowtimeId}
              onChange={(e) => setSelectedShowtimeId(e.target.value)}
              disabled={!selectedDate}
              className="w-full bg-[#1b1e28] border border-zinc-700/60 focus:border-red-600 text-white rounded-lg px-3 py-2 text-xs font-medium focus:outline-none transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <option value="">-- Suất chiếu --</option>
              {availableShowtimes.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.time} ({st.format})
                </option>
              ))}
            </select>
          </div>

          {/* Step 5: Action Button */}
          <div className="flex flex-col justify-end">
            <button
              type="button"
              onClick={handleProceedBooking}
              disabled={!isReady}
              className={`w-full py-2 px-4 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 h-[34px] ${
                isReady
                  ? 'bg-red-600 hover:bg-red-500 active:bg-red-700 text-white shadow-md shadow-red-950 cursor-pointer'
                  : 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
              }`}
            >
              <Ticket className="w-3.5 h-3.5" />
              <span>Mua Vé Nhanh</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
