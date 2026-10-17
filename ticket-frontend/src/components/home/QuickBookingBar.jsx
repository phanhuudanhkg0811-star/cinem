import { useState, useMemo, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Film, MapPin, Calendar, Clock, Ticket, ArrowRight, ChevronDown, Star, Search } from 'lucide-react';
import showtimesData from '../../mock/showtimes.json';

export default function QuickBookingBar({ movies }) {
  const navigate = useNavigate();

  const [selectedMovieId, setSelectedMovieId] = useState('');
  const [selectedCinema, setSelectedCinema] = useState('');
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedShowtimeId, setSelectedShowtimeId] = useState('');

  // Poster-first movie dropdown toggle
  const [movieDropdownOpen, setMovieDropdownOpen] = useState(false);
  const [movieSearch, setMovieSearch] = useState('');
  const dropdownRef = useRef(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setMovieDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // 1. Phim đang chiếu
  const availableMovies = useMemo(() => {
    return movies.filter((m) => m.status === 'now_showing');
  }, [movies]);

  // Filtered movies in dropdown search
  const filteredDropdownMovies = useMemo(() => {
    if (!movieSearch.trim()) return availableMovies;
    return availableMovies.filter((m) =>
      m.title.toLowerCase().includes(movieSearch.toLowerCase()) ||
      m.originalTitle?.toLowerCase().includes(movieSearch.toLowerCase())
    );
  }, [availableMovies, movieSearch]);

  const selectedMovie = useMemo(() => {
    return availableMovies.find((m) => m.id === parseInt(selectedMovieId, 10));
  }, [availableMovies, selectedMovieId]);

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

  // Handlers
  const handleSelectMovie = (movie) => {
    setSelectedMovieId(String(movie.id));
    setSelectedCinema('');
    setSelectedDate('');
    setSelectedShowtimeId('');
    setMovieDropdownOpen(false);
    setMovieSearch('');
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
    <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-10 sm:-mt-12 z-30">
      <div className="bg-white border border-gray-200/90 rounded-2xl p-4 sm:p-6 shadow-xl shadow-gray-400/20">
        {/* Header Bar */}
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-4 bg-[#034ea2] rounded-full" />
            <h3 className="text-xs sm:text-sm font-black text-[#034ea2] tracking-wider uppercase flex items-center gap-1.5">
              <span>MUA VÉ NHANH</span>
            </h3>
          </div>
          <span className="text-xs text-gray-400 hidden sm:inline">
            Chọn phim nhận diện qua Poster và chọn suất chiếu để đến thẳng phòng vé
          </span>
        </div>

        {/* 4 Select Steps & Action Button */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4 items-end">
          {/* Step 1: Chọn Phim (POSTER-FIRST IDENTIFIER DROPDOWN) */}
          <div className="space-y-1.5 relative" ref={dropdownRef}>
            <label className="text-[11px] font-extrabold text-gray-600 flex items-center gap-1 uppercase tracking-tight">
              <Film className="w-3.5 h-3.5 text-[#f26b38]" />
              <span>1. Chọn Phim</span>
            </label>

            {/* Custom Trigger Button with Poster Thumbnail */}
            <div
              onClick={() => setMovieDropdownOpen(!movieDropdownOpen)}
              className="w-full bg-gray-50/90 border border-gray-300 hover:border-[#f26b38] focus:border-[#f26b38] rounded-lg px-2.5 py-1.5 min-h-[42px] flex items-center justify-between cursor-pointer transition-all shadow-2xs"
            >
              {selectedMovie ? (
                <div className="flex items-center gap-2 min-w-0">
                  <img
                    src={selectedMovie.posterUrl}
                    alt={selectedMovie.title}
                    className="w-6 h-8 rounded object-cover shrink-0 shadow-2xs border border-gray-200"
                  />
                  <div className="text-left truncate">
                    <span className="text-xs font-black text-gray-900 block truncate">
                      {selectedMovie.title}
                    </span>
                    <span className="text-[10px] text-gray-500 block truncate">
                      {selectedMovie.duration}p • ⭐ {selectedMovie.rating}
                    </span>
                  </div>
                </div>
              ) : (
                <span className="text-xs font-semibold text-gray-500 pl-1">
                  -- Chọn phim --
                </span>
              )}
              <ChevronDown className="w-4 h-4 text-gray-400 shrink-0 ml-1" />
            </div>

            {/* Poster-First Dropdown Panel */}
            {movieDropdownOpen && (
              <div className="absolute top-full left-0 right-0 sm:w-80 mt-1 bg-white border border-gray-200 rounded-xl shadow-2xl z-50 overflow-hidden flex flex-col max-h-80">
                {/* Search input in dropdown */}
                <div className="p-2 border-b border-gray-100 bg-gray-50/70">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Tìm phim..."
                      value={movieSearch}
                      onChange={(e) => setMovieSearch(e.target.value)}
                      className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-gray-200 rounded-md focus:outline-none focus:border-[#f26b38]"
                      autoFocus
                    />
                  </div>
                </div>

                {/* Movie List with Thumbnails */}
                <div className="overflow-y-auto p-1.5 space-y-1">
                  {filteredDropdownMovies.map((movie) => (
                    <div
                      key={movie.id}
                      onClick={() => handleSelectMovie(movie)}
                      className={`flex items-center gap-2.5 p-2 rounded-lg cursor-pointer transition-colors ${
                        selectedMovieId === String(movie.id)
                          ? 'bg-orange-50 border border-orange-200'
                          : 'hover:bg-gray-100'
                      }`}
                    >
                      {/* Film Thumbnail */}
                      <img
                        src={movie.posterUrl}
                        alt={movie.title}
                        className="w-8 h-12 rounded object-cover shrink-0 shadow-2xs border border-gray-200"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] font-black px-1 py-0.2 rounded bg-orange-100 text-[#f26b38]">
                            {movie.ageRating}
                          </span>
                          <h4 className="text-xs font-bold text-gray-900 truncate">
                            {movie.title}
                          </h4>
                        </div>
                        <div className="flex items-center gap-2 text-[10px] text-gray-500 mt-0.5">
                          <span className="flex items-center gap-0.5 text-[#f26b38] font-bold">
                            <Star className="w-3 h-3 fill-current" />
                            {movie.rating}
                          </span>
                          <span>•</span>
                          <span>{movie.duration} phút</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Step 2: Chọn Rạp */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-extrabold text-gray-600 flex items-center gap-1 uppercase tracking-tight">
              <MapPin className="w-3.5 h-3.5 text-[#f26b38]" />
              <span>2. Chọn Rạp</span>
            </label>
            <select
              value={selectedCinema}
              onChange={handleCinemaChange}
              disabled={!selectedMovieId}
              className="w-full bg-gray-50/90 border border-gray-300 focus:border-[#f26b38] focus:bg-white text-gray-800 rounded-lg px-3 py-2.5 text-xs font-semibold focus:outline-none transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed min-h-[42px]"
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
            <label className="text-[11px] font-extrabold text-gray-600 flex items-center gap-1 uppercase tracking-tight">
              <Calendar className="w-3.5 h-3.5 text-[#f26b38]" />
              <span>3. Chọn Ngày</span>
            </label>
            <select
              value={selectedDate}
              onChange={handleDateChange}
              disabled={!selectedCinema}
              className="w-full bg-gray-50/90 border border-gray-300 focus:border-[#f26b38] focus:bg-white text-gray-800 rounded-lg px-3 py-2.5 text-xs font-semibold focus:outline-none transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed min-h-[42px]"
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
            <label className="text-[11px] font-extrabold text-gray-600 flex items-center gap-1 uppercase tracking-tight">
              <Clock className="w-3.5 h-3.5 text-[#f26b38]" />
              <span>4. Chọn Suất</span>
            </label>
            <select
              value={selectedShowtimeId}
              onChange={(e) => setSelectedShowtimeId(e.target.value)}
              disabled={!selectedDate}
              className="w-full bg-gray-50/90 border border-gray-300 focus:border-[#f26b38] focus:bg-white text-gray-800 rounded-lg px-3 py-2.5 text-xs font-semibold focus:outline-none transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed min-h-[42px]"
            >
              <option value="">-- Chọn suất chiếu --</option>
              {availableShowtimes.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.startTime} ({st.format} - {st.roomName})
                </option>
              ))}
            </select>
          </div>

          {/* Step 5: Nút Mua Vé Nhanh */}
          <div>
            <button
              type="button"
              onClick={handleProceedBooking}
              disabled={!isReady}
              className={`w-full py-2.5 px-4 rounded-lg font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all min-h-[42px] cursor-pointer ${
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
