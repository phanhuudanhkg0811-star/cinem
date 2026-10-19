import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Film, Clock, Users, ChevronRight, Sparkles, Filter } from 'lucide-react';
import showtimesData from '../../mock/showtimes.json';

export default function FilmStripTimeline({ movies }) {
  const [selectedDate, setSelectedDate] = useState('2026-10-17');
  const [selectedRoomFilter, setSelectedRoomFilter] = useState('all');

  const dates = [
    { label: 'Hôm nay', date: '2026-10-17', dayOfWeek: 'Thứ 7' },
    { label: 'Ngày mai', date: '2026-10-18', dayOfWeek: 'Chủ Nhật' },
    { label: '19/10', date: '2026-10-19', dayOfWeek: 'Thứ 2' },
  ];

  // Trục thời gian từ 09:00 đến 24:00 (15 tiếng = 900 phút)
  const TIMELINE_START_HOUR = 9;
  const TIMELINE_TOTAL_HOURS = 15;
  const TIMELINE_TOTAL_MINUTES = TIMELINE_TOTAL_HOURS * 60;

  // Các mốc giờ trên thước đo
  const timeMarkers = [9, 11, 13, 15, 17, 19, 21, 23, 24];

  // Map movieId sang thông tin phim
  const movieMap = useMemo(() => {
    const map = {};
    (movies || []).forEach((m) => {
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

  // Tính vị trí và chiều rộng chuẩn xác 100% theo trục 09:00 - 24:00
  const calculatePosition = (timeStr, durationMinutes = 120) => {
    const [hours, minutes] = timeStr.split(':').map(Number);
    const startTotalMinutes = hours * 60 + minutes;
    const timelineStartMinutes = TIMELINE_START_HOUR * 60;

    const leftPercent = Math.max(0, ((startTotalMinutes - timelineStartMinutes) / TIMELINE_TOTAL_MINUTES) * 100);
    const widthPercent = Math.min(100 - leftPercent, (durationMinutes / TIMELINE_TOTAL_MINUTES) * 100);

    // Tính giờ kết thúc
    const endMinutesTotal = startTotalMinutes + durationMinutes;
    const endHours = Math.floor(endMinutesTotal / 60) % 24;
    const endMins = endMinutesTotal % 60;
    const endTimeStr = `${String(endHours).padStart(2, '0')}:${String(endMins).padStart(2, '0')}`;

    return {
      left: `${leftPercent}%`,
      width: `${Math.max(widthPercent, 14)}%`,
      endTimeStr,
    };
  };

  const filteredRoomEntries = Object.entries(timelineRooms).filter(([roomName]) => {
    if (selectedRoomFilter === 'all') return true;
    if (selectedRoomFilter === 'imax') return roomName.includes('IMAX');
    if (selectedRoomFilter === 'dolby') return roomName.includes('Dolby');
    return true;
  });

  return (
    <section id="showtimes" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-16 sm:mt-20">
      {/* Section Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between pb-4 border-b border-gray-200 gap-4">
        <div className="flex items-center gap-3">
          <span className="w-1.5 h-7 bg-[#034ea2] rounded-xs" />
          <div>
            <h2 className="text-xl sm:text-2xl font-black uppercase tracking-wide text-gray-900 flex items-center gap-2">
              <span>Lịch Chiếu Film Strip</span>
              <span className="px-2 py-0.5 rounded text-[10px] font-black bg-orange-100 text-[#f26b38] uppercase">
                Cinema-Native Reel
              </span>
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              Khung dải phim trực quan — Tọa độ vạch giờ chuẩn xác theo thời lượng thực tế
            </p>
          </div>
        </div>

        {/* Date Selector Pills & Room Filters */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Lọc ngày */}
          <div className="flex items-center gap-1.5 bg-gray-100 p-1 rounded-xl border border-gray-200">
            {dates.map((d) => (
              <button
                key={d.date}
                type="button"
                onClick={() => setSelectedDate(d.date)}
                className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer ${
                  selectedDate === d.date
                    ? 'bg-[#034ea2] text-white shadow-xs'
                    : 'text-gray-600 hover:text-black hover:bg-gray-200/60'
                }`}
              >
                {d.label}
              </button>
            ))}
          </div>

          {/* Lọc phòng */}
          <div className="hidden sm:flex items-center gap-1 bg-gray-100 p-1 rounded-xl border border-gray-200 text-xs font-bold text-gray-600">
            <button
              type="button"
              onClick={() => setSelectedRoomFilter('all')}
              className={`px-2.5 py-1 rounded-lg cursor-pointer ${
                selectedRoomFilter === 'all' ? 'bg-white text-gray-900 shadow-xs' : 'hover:text-black'
              }`}
            >
              Tất Cả Phòng
            </button>
            <button
              type="button"
              onClick={() => setSelectedRoomFilter('imax')}
              className={`px-2.5 py-1 rounded-lg cursor-pointer ${
                selectedRoomFilter === 'imax' ? 'bg-[#f26b38] text-white shadow-xs' : 'hover:text-black'
              }`}
            >
              IMAX Laser
            </button>
            <button
              type="button"
              onClick={() => setSelectedRoomFilter('dolby')}
              className={`px-2.5 py-1 rounded-lg cursor-pointer ${
                selectedRoomFilter === 'dolby' ? 'bg-[#034ea2] text-white shadow-xs' : 'hover:text-black'
              }`}
            >
              Dolby Atmos
            </button>
          </div>
        </div>
      </div>

      {/* Film Strip Timeline Container */}
      <div className="mt-6 bg-[#11131a] rounded-2xl border border-gray-800 p-4 sm:p-6 shadow-2xl overflow-hidden">
        {/* Horizontal scroll container for perfect mobile responsiveness */}
        <div className="overflow-x-auto pb-3 select-none min-w-[700px]">
          {/* Top Time Ruler (Căn chỉnh tuyệt đối 100% khớp với timeline track) */}
          <div className="relative border-b border-gray-700/80 pb-3 mb-4 pl-40 sm:pl-48 pr-4">
            <div className="relative h-6 w-full">
              {timeMarkers.map((hour) => {
                const percent = ((hour - TIMELINE_START_HOUR) / TIMELINE_TOTAL_HOURS) * 100;
                const label = `${String(hour === 24 ? 24 : hour).padStart(2, '0')}:00`;

                return (
                  <div
                    key={hour}
                    style={{ left: `${percent}%` }}
                    className="absolute -translate-x-1/2 flex flex-col items-center pointer-events-none"
                  >
                    <span className="text-[11px] font-mono font-bold text-gray-400">
                      {label}
                    </span>
                    <span className="h-2 w-0.5 bg-gray-600 mt-1" />
                  </div>
                );
              })}
            </div>
          </div>

          {/* Rooms and Film Strips */}
          <div className="space-y-4">
            {filteredRoomEntries.map(([roomName, showtimes]) => (
              <div key={roomName} className="flex items-stretch gap-3">
                {/* Room Name Badge */}
                <div className="w-36 sm:w-44 shrink-0 bg-[#1c1f2b] p-3 rounded-xl border border-gray-700/70 flex flex-col justify-between">
                  <div>
                    <span className="text-[10px] font-mono font-bold text-[#f26b38] uppercase tracking-wider block">
                      CINEM HALL
                    </span>
                    <h4 className="text-xs font-black text-white leading-snug mt-0.5">
                      {roomName}
                    </h4>
                  </div>
                  <span className="text-[10px] text-gray-400 font-medium">
                    {showtimes.length} Suất Chiếu
                  </span>
                </div>

                {/* Film Strip Track with 35mm Sprocket Holes & Guidelines */}
                <div className="flex-1 relative h-24 bg-[#0a0c12] rounded-xl border border-gray-800 overflow-hidden shadow-inner">
                  {/* Vertical Guidelines for each time marker */}
                  <div className="absolute inset-0 pointer-events-none">
                    {timeMarkers.map((hour) => {
                      const percent = ((hour - TIMELINE_START_HOUR) / TIMELINE_TOTAL_HOURS) * 100;
                      return (
                        <div
                          key={hour}
                          style={{ left: `${percent}%` }}
                          className="absolute top-0 bottom-0 w-px bg-white/[0.04]"
                        />
                      );
                    })}
                  </div>

                  {/* 35mm Sprocket Holes Top */}
                  <div className="absolute top-1 left-0 right-0 flex justify-between px-2 pointer-events-none opacity-30">
                    {[...Array(34)].map((_, i) => (
                      <div key={i} className="w-1.5 h-1 rounded-xs bg-gray-400" />
                    ))}
                  </div>

                  {/* 35mm Sprocket Holes Bottom */}
                  <div className="absolute bottom-1 left-0 right-0 flex justify-between px-2 pointer-events-none opacity-30">
                    {[...Array(34)].map((_, i) => (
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
                      const { left, width, endTimeStr } = calculatePosition(
                        st.startTime || st.time,
                        movie.duration
                      );

                      return (
                        <Link
                          key={st.id}
                          to={`/booking/${st.id}`}
                          style={{ left, width }}
                          className="group absolute top-0 bottom-0 rounded-lg bg-gradient-to-r from-[#034ea2] to-[#022e61] hover:from-[#f26b38] hover:to-[#d9531e] border border-blue-400/50 hover:border-orange-300 p-2 text-white flex items-center justify-between transition-all hover:scale-[1.02] hover:z-20 shadow-md cursor-pointer overflow-hidden"
                          title={`${movie.title} • ${st.startTime || st.time} - ${endTimeStr} (${movie.duration} phút)`}
                        >
                          <div className="flex items-center gap-2 min-w-0 pr-1">
                            {movie.posterUrl && (
                              <img
                                src={movie.posterUrl}
                                alt={movie.title}
                                className="w-7 h-10 rounded object-cover shrink-0 hidden sm:block border border-white/20 shadow-xs"
                              />
                            )}
                            <div className="min-w-0 truncate">
                              <div className="flex items-center gap-1.5">
                                <span className="text-[11px] font-black text-amber-300 group-hover:text-white font-mono shrink-0">
                                  {st.startTime || st.time}
                                </span>
                                <span className="text-[10px] text-blue-200 group-hover:text-white/80 font-mono hidden md:inline">
                                  - {endTimeStr}
                                </span>
                              </div>
                              <h5 className="text-[11px] font-bold text-white truncate leading-tight">
                                {movie.title}
                              </h5>
                              <span className="text-[9px] font-medium text-blue-200 group-hover:text-white/90 truncate block">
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
        </div>

        {/* Legend Indicator */}
        <div className="mt-4 pt-3 border-t border-gray-800 flex flex-wrap items-center justify-between text-xs text-gray-400 gap-2">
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
          <span className="text-[11px] text-gray-400 font-mono">
            * Kéo cuộn ngang để xem toàn bộ lịch chiếu từ 09:00 đến 24:00 • Nhấp để đặt vé
          </span>
        </div>
      </div>
    </section>
  );
}
