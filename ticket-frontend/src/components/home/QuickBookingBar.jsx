import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Film, MapPin, Calendar, Clock, Ticket, Sparkles } from 'lucide-react';
import { motion } from 'motion/react';
import showtimesData from '../../mock/showtimes.json';

export default function QuickBookingBar({ movies }) {
  const navigate = useNavigate();

  const [selectedMovieId, setSelectedMovieId] = useState('');
  const [selectedCinema, setSelectedCinema] = useState('');
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedShowtimeId, setSelectedShowtimeId] = useState('');

  // 1. Danh sách các phim có lịch chiếu
  const availableMovies = useMemo(() => {
    return movies.filter((m) => m.status === 'now_showing');
  }, [movies]);

  // 2. Danh sách rạp có chiếu phim đã chọn
  const availableCinemas = useMemo(() => {
    if (!selectedMovieId) return [];
    const movieIdNum = parseInt(selectedMovieId, 10);
    const cinemas = showtimesData
      .filter((st) => st.movieId === movieIdNum)
      .map((st) => st.cinemaName);
    return Array.from(new Set(cinemas));
  }, [selectedMovieId]);

  // 3. Danh sách ngày chiếu cho phim & rạp đã chọn
  const availableDates = useMemo(() => {
    if (!selectedMovieId || !selectedCinema) return [];
    const movieIdNum = parseInt(selectedMovieId, 10);
    const dates = showtimesData
      .filter((st) => st.movieId === movieIdNum && st.cinemaName === selectedCinema)
      .map((st) => st.date);
    return Array.from(new Set(dates));
  }, [selectedMovieId, selectedCinema]);

  // 4. Danh sách suất chiếu tương ứng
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

  // Handle cascading changes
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

  // Helper date label
  const formatDateLabel = (dateStr) => {
    if (dateStr === '2026-10-17') return 'Hôm nay (17/10)';
    if (dateStr === '2026-10-18') return 'Ngày mai (18/10)';
    return dateStr;
  };

  return (
    <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-10 sm:-mt-12 z-20">
      <div className="glass-panel rounded-3xl p-4 sm:p-6 shadow-2xl border border-rose-500/30 bg-slate-900/90 backdrop-blur-2xl">
        {/* Top Tag */}
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-white/10">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
            <h3 className="text-xs sm:text-sm font-bold text-white tracking-wide flex items-center gap-2">
              <Ticket className="w-4 h-4 text-rose-500" />
              <span>MUA VÉ NHANH 4 BƯỚC</span>
              <span className="hidden sm:inline text-[10px] text-slate-400 font-normal">
                (Phong cách Galaxy Cinema & CGV)
              </span>
            </h3>
          </div>

          <span className="text-[11px] font-mono text-rose-400 font-semibold bg-rose-500/10 px-2.5 py-0.5 rounded-full border border-rose-500/20">
            Giữ chỗ tức thì 1s
          </span>
        </div>

        {/* 4 Steps Selector Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-center">
          {/* Step 1: Chọn Phim */}
          <div className="relative">
            <label className="text-[10px] font-bold text-slate-400 block mb-1 uppercase tracking-wider flex items-center gap-1">
              <span className="w-4 h-4 rounded-full bg-rose-600/30 text-rose-300 flex items-center justify-center text-[9px] font-bold">1</span>
              Chọn Phim
            </label>
            <div className="relative">
              <Film className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                value={selectedMovieId}
                onChange={handleMovieChange}
                className="w-full bg-slate-950/80 border border-white/10 rounded-xl pl-9 pr-8 py-2.5 text-xs text-white focus:outline-none focus:border-rose-500 transition-colors appearance-none cursor-pointer truncate"
              >
                <option value="">-- Chọn phim đang chiếu --</option>
                {availableMovies.map((m) => (
                  <option key={m.id} value={m.id}>
                    [{m.ageRating}] {m.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Step 2: Chọn Rạp */}
          <div className="relative">
            <label className="text-[10px] font-bold text-slate-400 block mb-1 uppercase tracking-wider flex items-center gap-1">
              <span className="w-4 h-4 rounded-full bg-rose-600/30 text-rose-300 flex items-center justify-center text-[9px] font-bold">2</span>
              Chọn Rạp
            </label>
            <div className="relative">
              <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                value={selectedCinema}
                onChange={handleCinemaChange}
                disabled={!selectedMovieId}
                className="w-full bg-slate-950/80 border border-white/10 rounded-xl pl-9 pr-8 py-2.5 text-xs text-white focus:outline-none focus:border-rose-500 disabled:opacity-40 disabled:cursor-not-allowed transition-colors appearance-none cursor-pointer truncate"
              >
                <option value="">
                  {selectedMovieId ? '-- Chọn cụm rạp --' : 'Vui lòng chọn phim trước'}
                </option>
                {availableCinemas.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Step 3: Chọn Ngày */}
          <div className="relative">
            <label className="text-[10px] font-bold text-slate-400 block mb-1 uppercase tracking-wider flex items-center gap-1">
              <span className="w-4 h-4 rounded-full bg-rose-600/30 text-rose-300 flex items-center justify-center text-[9px] font-bold">3</span>
              Chọn Ngày
            </label>
            <div className="relative">
              <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                value={selectedDate}
                onChange={handleDateChange}
                disabled={!selectedCinema}
                className="w-full bg-slate-950/80 border border-white/10 rounded-xl pl-9 pr-8 py-2.5 text-xs text-white focus:outline-none focus:border-rose-500 disabled:opacity-40 disabled:cursor-not-allowed transition-colors appearance-none cursor-pointer truncate"
              >
                <option value="">
                  {selectedCinema ? '-- Chọn ngày chiếu --' : 'Vui lòng chọn rạp trước'}
                </option>
                {availableDates.map((d) => (
                  <option key={d} value={d}>
                    {formatDateLabel(d)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Step 4: Chọn Suất Chiếu */}
          <div className="relative">
            <label className="text-[10px] font-bold text-slate-400 block mb-1 uppercase tracking-wider flex items-center gap-1">
              <span className="w-4 h-4 rounded-full bg-rose-600/30 text-rose-300 flex items-center justify-center text-[9px] font-bold">4</span>
              Suất Chiếu
            </label>
            <div className="relative">
              <Clock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                value={selectedShowtimeId}
                onChange={(e) => setSelectedShowtimeId(e.target.value)}
                disabled={!selectedDate}
                className="w-full bg-slate-950/80 border border-white/10 rounded-xl pl-9 pr-8 py-2.5 text-xs text-white focus:outline-none focus:border-rose-500 disabled:opacity-40 disabled:cursor-not-allowed transition-colors appearance-none cursor-pointer truncate"
              >
                <option value="">
                  {selectedDate ? '-- Chọn giờ chiếu --' : 'Vui lòng chọn ngày'}
                </option>
                {availableShowtimes.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.time} ({st.format})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Action Button: Mua Vé Nhanh */}
          <div className="pt-3 sm:pt-4 lg:pt-5">
            <motion.button
              type="button"
              disabled={!isReady}
              onClick={handleProceedBooking}
              whileHover={isReady ? { scale: 1.03 } : {}}
              whileTap={isReady ? { scale: 0.96 } : {}}
              className={`w-full relative overflow-hidden group flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs sm:text-sm font-bold text-white transition-all shadow-lg ${
                isReady
                  ? 'bg-gradient-to-r from-rose-600 via-rose-500 to-rose-600 shadow-rose-600/40 cursor-pointer animate-glow'
                  : 'bg-slate-800 text-slate-500 border border-white/5 opacity-50 cursor-not-allowed'
              }`}
            >
              {isReady && (
                <span className="pointer-events-none absolute top-0 -left-full w-full h-full bg-gradient-to-r from-transparent via-white/30 to-transparent group-hover:animate-[shimmer_1.5s_infinite]" />
              )}
              <Ticket className="w-4 h-4" />
              <span>Vào Chọn Ghế</span>
            </motion.button>
          </div>
        </div>
      </div>
    </div>
  );
}
