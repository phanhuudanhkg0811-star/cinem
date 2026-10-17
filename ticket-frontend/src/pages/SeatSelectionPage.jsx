import { useState, useEffect, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ChevronLeft, Clock, AlertCircle } from 'lucide-react';
import movieService from '../services/movieService';
import bookingService from '../services/bookingService';
import useSeatLockTimer from '../hooks/useSeatLockTimer';
import ScreenCurved from '../components/cinema/ScreenCurved';
import SeatMatrix from '../components/cinema/SeatMatrix';
import SeatLegend from '../components/cinema/SeatLegend';
import BookingSummaryBar from '../components/cinema/BookingSummaryBar';
import MockPaymentModal from '../components/cinema/MockPaymentModal';

export default function SeatSelectionPage() {
  const { showtimeId } = useParams();
  const navigate = useNavigate();

  const [showtime, setShowtime] = useState(null);
  const [movie, setMovie] = useState(null);
  const [seatMap, setSeatMap] = useState([]);
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [bookingCode, setBookingCode] = useState('');

  // Tách biệt logic đếm lùi Redis TTL qua Custom Hook
  const handleTimeout = useCallback(() => {
    setSelectedSeats([]);
  }, []);

  const { isExpired, isUrgent, formatTime, resetTimer } = useSeatLockTimer(300, handleTimeout);

  // Tải dữ liệu qua tầng Service
  useEffect(() => {
    async function loadData() {
      const st = await movieService.getShowtimeById(showtimeId);
      setShowtime(st);

      if (st) {
        const mv = await movieService.getMovieById(st.movieId);
        setMovie(mv);
        const seats = await bookingService.getSeatMap(st.id);
        setSeatMap(seats);
      }
    }
    loadData();
  }, [showtimeId]);

  // Handler chọn ghế (bọc useCallback để giữ nguyên tham chiếu cho React.memo)
  const handleSeatClick = useCallback((seat) => {
    setSelectedSeats((prev) => {
      const isAlreadySelected = prev.some((s) => s.id === seat.id);
      if (isAlreadySelected) {
        return prev.filter((s) => s.id !== seat.id);
      }
      if (prev.length >= 8) {
        alert('Mỗi lần giao dịch được chọn tối đa 8 ghế để đảm bảo an toàn phòng vé!');
        return prev;
      }
      return [...prev, seat];
    });
  }, []);

  // Tính tổng tiền
  const calculateTotal = useCallback(() => {
    if (!showtime) return 0;
    return selectedSeats.reduce((sum, seat) => {
      if (seat.type === 'couple') return sum + showtime.priceCouple;
      if (seat.type === 'vip') return sum + showtime.priceVip;
      return sum + showtime.priceStandard;
    }, 0);
  }, [selectedSeats, showtime]);

  // Luồng hoàn tất đặt vé
  const handleProceedCheckout = async () => {
    if (selectedSeats.length === 0 || !showtime) return;
    const res = await bookingService.createBooking({
      showtimeId: showtime.id,
      seatIds: selectedSeats.map((s) => s.id),
      totalAmount: calculateTotal(),
    });
    setBookingCode(res.bookingCode);
    setShowModal(true);
  };

  if (!showtime || !movie) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-400">
        Đang tải sơ đồ phòng chiếu...
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-36 text-slate-100">
      {/* Top Header Bar */}
      <div className="glass-panel border-b border-white/10 sticky top-16 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
          <Link
            to={`/movies/${movie.id}`}
            className="flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-white"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Đổi Suất Chiếu</span>
          </Link>

          {/* Showtime metadata */}
          <div className="text-center sm:text-left">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <span>{movie.title}</span>
              <span className="px-2 py-0.5 rounded text-[10px] bg-rose-500/20 text-rose-300 border border-rose-500/30">
                {showtime.format}
              </span>
            </h2>
            <p className="text-[11px] text-slate-400">
              {showtime.cinemaName} • {showtime.roomName} • Suất:{' '}
              <strong className="text-white">{showtime.time}</strong> ({showtime.date})
            </p>
          </div>

          {/* Redis TTL Timer */}
          <div
            className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border font-mono text-xs font-bold transition-all ${
              isUrgent
                ? 'bg-red-500/20 text-red-400 border-red-500/50 animate-bounce'
                : 'bg-amber-500/10 text-amber-300 border-amber-500/30'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Giữ ghế: {formatTime}</span>
          </div>
        </div>
      </div>

      {/* Redis Expiry Warning Alert */}
      {isExpired && (
        <div className="max-w-xl mx-auto mt-6 px-4">
          <div className="p-4 rounded-2xl bg-red-950/80 border border-red-500/40 text-red-200 text-xs flex items-center gap-3">
            <AlertCircle className="w-5 h-5 flex-shrink-0 text-red-400" />
            <div className="flex-1">
              <strong>Hết thời gian giữ chỗ!</strong> Hệ thống Redis đã tự động nhả ghế để đảm bảo công bằng cho khách hàng khác.
            </div>
            <button
              type="button"
              onClick={resetTimer}
              className="px-3 py-1 rounded-lg bg-red-600 text-white font-bold hover:bg-red-500 cursor-pointer"
            >
              Chọn lại
            </button>
          </div>
        </div>
      )}

      {/* Screen Curved with Projector Light */}
      <ScreenCurved />

      {/* Seat Matrix (Rows A to H, memoized seats) */}
      <SeatMatrix
        seatMap={seatMap}
        selectedSeats={selectedSeats}
        isDisabled={isExpired}
        onSelectSeat={handleSeatClick}
      />

      {/* Seat Legend */}
      <SeatLegend
        priceStandard={showtime.priceStandard}
        priceVip={showtime.priceVip}
        priceCouple={showtime.priceCouple}
      />

      {/* Floating Summary & Shimmer Checkout Bar */}
      <BookingSummaryBar
        selectedSeats={selectedSeats}
        totalPrice={calculateTotal()}
        isDisabled={isExpired}
        onProceed={handleProceedCheckout}
      />

      {/* Mock Payment Modal */}
      <MockPaymentModal
        isOpen={showModal}
        bookingCode={bookingCode}
        movie={movie}
        showtime={showtime}
        selectedSeats={selectedSeats}
        totalPrice={calculateTotal()}
        onClose={() => setShowModal(false)}
        onFinish={() => {
          setShowModal(false);
          navigate('/');
        }}
      />
    </div>
  );
}
