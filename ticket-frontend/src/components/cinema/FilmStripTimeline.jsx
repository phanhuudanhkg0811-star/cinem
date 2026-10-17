import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Film, Clock, Users, ChevronRight, Sparkles } from 'lucide-react';
import showtimesData from '../../mock/showtimes.json';

export default function FilmStripTimeline({ movies }) {
  const [selectedDate, setSelectedDate] = useState('2026-10-17');

  const dates = [
    { label: 'Hôm nay', date: '2026-10-17', dayOfWeek: 'Thứ 7' },
    { label: 'Ngày mai', date: '2026-10-18', dayOfWeek: 'Chủ Nhật' },
    { label: '19/10', date: '2026-10-19', dayOfWeek: 'Thứ 2' },
  ];

  // Các mốc giờ từ 09:00 đến 23:00 (mỗi mốc 2 tiếng)
  const timeMarkers = ['09:00', '11:00', '13:00', '15:00', '17:00', '19:00', '21:00', '23:00'];

  // Map movieId sang thông tin phim
  const movieMap = useMemo(() => {
    const map = {};
    movies.forEach((m) => {
      map[m.id] = m;
    });
    return map;
  }, [movies]);

  // Nhóm suất chiếu theo phòng chiếu (Hall / Room)
  const timelineRooms = useMemo(() => {
    const rooms = {
      'Phòng IMAX Laser 01': [],
      'Phòng Chiếu 02 (Dolby Atmos)': [],
      'Phòng Chiếu 03 (Standard)': [],
    };

    showtimesData
      .filter((st) => st.date === selectedDate)
      .forEach((st) => {
        const roomKey = st.roomName || 'Phòng Chiếu 03 (Standard)';
        if (!rooms[roomKey]) rooms[roomKey] = [];
        rooms[roomKey].push(st);
      });

    return rooms;
  }, [selectedDate]);

  // Tính vị trí phần trăm trên trục timeline từ 09:00 (0%) đến 24:00 (100%)
  const calculatePosition = (timeStr, durationMinutes = 120) => {
    const [hours, minutes] = timeStr.split(':').map(Number);
    const startTotalMinutes = hours * 60 + minutes;
    const timelineStartMinutes = 9 * 60; // 09:00
    const timelineTotalMinutes = 15 * 60; // 15 tiếng (09:00 -> 24:00)

    const leftPercent = Math.max(0, ((startTotalMinutes - timelineStartMinutes) / timelineTotalMinutes) * 100);
    const widthPercent = Math.min(100 - leftPercent, (durationMinutes / timelineTotalMinutes) * 100);

    return {
      left: `${leftPercent}%`,
      width: `${Math.max(widthPercent, 12)}%`,
    };
  };

  return (
    <section id="showtimes" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-16 sm:mt-20">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-gray-200 gap-4">
        <div className="flex items-center gap-3">
          <span className="w-1.5 h-7 bg-[#034ea2] rounded-xs" />
          <div>
            <h2 className="text-xl sm:text-2xl font-black uppercase tracking-wide text-gray-900 flex items-center gap-2">
              <span>Lịch Chiếu Film Strip</span>
              <span className="px-2 py-0.5 rounded text-[10px] font-black bg-orange-100 text-[#f26b38] uppercase">
                Interactive Timeline
              </span>
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              Xem lịch chiếu dưới dạng dải phim ngang cinema-native độc quyền
            </p>
          </div>
        </div>

        {/* Date Selector Pills */}
        <div className="flex items-center gap-2 bg-gray-100 p-1 rounded-xl border border-gray-200">
          {dates.map((d) => (
            <button
              key={d.date}
              type="button"
              onClick={() => setSelectedDate(d.date)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer ${
                selectedDate === d.date
                  ? 'bg-[#034ea2] text-white shadow-xs'
                  : 'text-gray-600 hover:text-black hover:bg-gray-200/60'
              }`}
            >
              {d.label}
            </button>
          ))}
        </div>
      </div>

      {/* Film Strip Timeline Container */}
      <div className="mt-6 bg-[#181a24] rounded-2xl border border-gray-800 p-4 sm:p-6 shadow-xl overflow-hidden">
        {/* Top Time Ruler */}
        <div className="relative border-b border-gray-700/80 pb-3 mb-4 pl-36 sm:pl-48">
          <div className="flex justify-between text-[11px] font-mono font-bold text-gray-400 select-none">
            {timeMarkers.map((time) => (
              <div key={time} className="flex flex-col items-center">
                <span>{time}</span>
                <span className="h-1.5 w-0.5 bg-gray-600 mt-1" />
              </div>
            ))}
          </div>
        </div>

        {/* Rooms and Film Strips */}
        <div className="space-y-4">
          {Object.entries(timelineRooms).map(([roomName, showtimes]) => (
            <div key={roomName} className="flex items-center gap-3">
              {/* Room Name Badge */}
              <div className="w-32 sm:w-44 shrink-0 bg-[#222533] p-2.5 rounded-xl border border-gray-700/60">
                <span className="text-[10px] font-mono font-bold text-[#f26b38] uppercase tracking-wider block">
                  RẠP CINEM
                </span>
                <h4 className="text-xs font-black text-white truncate">
                  {roomName}
                </h4>
              </div>

              {/* Film Strip Track */}
              <div className="flex-1 relative h-20 bg-[#12141c] rounded-xl border border-gray-800 overflow-hidden">
                {/* Sprocket Holes (Lỗ răng cưa dải phim trên và dưới) */}
                <div className="absolute top-1 left-0 right-0 flex justify-between px-2 pointer-events-none opacity-40">
                  {[...Array(30)].map((_, i) => (
                    <div key={i} className="w-1.5 h-1 rounded-xs bg-gray-400" />
                  ))}
                </div>
                <div className="absolute bottom-1 left-0 right-0 flex justify-between px-2 pointer-events-none opacity-40">
                  {[...Array(30)].map((_, i) => (
                    <div key={i} className="w-1.5 h-1 rounded-xs bg-gray-400" />
                  ))}
                </div>

                {/* Showtimes on Track */}
                <div className="absolute inset-0 top-3 bottom-3 mx-1">
                  {showtimes.map((st) => {
                    const movie = movieMap[st.movieId] || {
                      title: 'Phim Chiếu Rạp',
                      duration: 120,
                      posterUrl: '',
                    };
                    const { left, width } = calculatePosition(st.startTime || st.time, movie.duration);

                    return (
                      <Link
                        key={st.id}
                        to={`/booking/${st.id}`}
                        style={{ left, width }}
                        className="group absolute top-0 bottom-0 rounded-lg bg-gradient-to-r from-[#034ea2]/90 to-[#022f64] hover:from-[#f26b38] hover:to-[#d9531e] border border-blue-400/40 hover:border-orange-300 p-2 text-white flex items-center justify-between transition-all hover:scale-[1.02] hover:z-20 shadow-md cursor-pointer overflow-hidden"
                        title={`${movie.title} • ${st.startTime || st.time} (${movie.duration} phút)`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          {movie.posterUrl && (
                            <img
                              src={movie.posterUrl}
                              alt={movie.title}
                              className="w-6 h-8 rounded object-cover shrink-0 hidden sm:block border border-white/20"
                            />
                          )}
                          <div className="truncate">
                            <span className="text-[11px] font-black block truncate tracking-tight">
                              {st.startTime || st.time} • {movie.title}
                            </span>
                            <span className="text-[9px] font-semibold text-blue-200 group-hover:text-white/90 block">
                              {st.format} • {movie.duration}p
                            </span>
                          </div>
                        </div>

                        <ChevronRight className="w-4 h-4 text-white/70 group-hover:text-white shrink-0" />
                      </Link>
                    );
                  })}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Legend Indicator */}
        <div className="mt-4 pt-3 border-t border-gray-800/80 flex flex-wrap items-center justify-between text-xs text-gray-400 gap-2">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-[#034ea2] border border-blue-400" />
              <span>Suất Chiếu Tiêu Chuẩn</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-[#f26b38] border border-orange-400" />
              <span>Đang Chọn / Tương Tác</span>
            </span>
          </div>
          <span className="text-[11px] text-gray-500 font-mono">
            * Nhấp vào một khung dải phim để đến thẳng phòng chọn ghế
          </span>
        </div>
      </div>
    </section>
  );
}
