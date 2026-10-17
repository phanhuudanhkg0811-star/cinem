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
import FnBComboModal from '../components/cinema/FnBComboModal';

export default function SeatSelectionPage() {
  const { showtimeId } = useParams();
  const navigate = useNavigate();

  const [showtime, setShowtime] = useState(null);
  const [movie, setMovie] = useState(null);
  const [seatMap, setSeatMap] = useState([]);
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [showFnBModal, setShowFnBModal] = useState(false);
  const [selectedCombos, setSelectedCombos] = useState([]);
  const [grandTotalAmount, setGrandTotalAmount] = useState(0);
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

  // Handler chọn ghế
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

  // Tính tổng tiền vé
  const calculateTotal = useCallback(() => {
    if (!showtime) return 0;
    return selectedSeats.reduce((sum, seat) => {
      if (seat.type === 'couple') return sum + showtime.priceCouple;
      if (seat.type === 'vip') return sum + showtime.priceVip;
      return sum + showtime.priceStandard;
    }, 0);
  }, [selectedSeats, showtime]);

  // Bước 1: Mở Modal chọn Combo Bắp Nước sau khi đã chọn ghế
  const handleProceedToFnB = () => {
    if (selectedSeats.length === 0 || !showtime) return;
    setShowFnBModal(true);
  };

  // Bước 2: Xác nhận bắp nước (hoặc bỏ qua) -> Lưu vé và kích hoạt thanh toán
  const handleConfirmFnBAndCheckout = async (combos = []) => {
    setSelectedCombos(combos);
    setShowFnBModal(false);

    const seatTotal = calculateTotal();
    const fnbTotal = combos.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const grandTotal = seatTotal + fnbTotal;
    setGrandTotalAmount(grandTotal);

    const res = await bookingService.createBooking({
      showtimeId: showtime.id,
      seatIds: selectedSeats.map((s) => s.id),
      totalAmount: grandTotal,
      combos,
    });

    // Lưu vé vào LocalStorage để hỗ trợ xem lại vé điện tử & mã QR (Ví vé của tôi)
    try {
      const existing = JSON.parse(localStorage.getItem('cinem_saved_tickets') || '[]');
      const newTicket = {
        bookingCode: res.bookingCode,
        createdAt: res.createdAt || new Date().toISOString(),
        paymentStatus: 'PAID',
        movie: {
          id: movie.id,
          title: movie.title,
          posterUrl: movie.posterUrl,
          duration: movie.duration,
          ageRating: movie.ageRating,
        },
        showtime: {
          id: showtime.id,
          cinemaName: showtime.cinemaName,
          roomName: showtime.roomName,
          date: showtime.date,
          time: showtime.time,
          format: showtime.format,
        },
        seats: selectedSeats.map((s) => ({ id: s.id, label: s.label, type: s.type })),
        combos,
        seatTotal,
        fnbTotal,
        grandTotal,
        qrData: res.qrData || `CINEM:${res.bookingCode}:${showtime.id}`,
      };
      localStorage.setItem('cinem_saved_tickets', JSON.stringify([newTicket, ...existing]));
    } catch (e) {
      console.warn('Lỗi lưu vé vào localStorage', e);
    }

    setBookingCode(res.bookingCode);
    setShowModal(true);
  };

  if (!showtime || !movie) {
    return (
      <div className="min-h-screen flex items-center justify-center text-gray-500 bg-[#fdfdfd]">
        Đang tải sơ đồ phòng chiếu CINEM...
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-36 bg-[#fdfdfd] text-[#333333]">
      {/* Top Header Bar */}
      <div className="bg-white border-b border-gray-200 sticky top-20 z-30 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <Link
            to={`/movies/${movie.id}`}
            className="flex items-center gap-1 text-xs font-extrabold text-gray-600 hover:text-[#f26b38] transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Đổi Suất Chiếu</span>
          </Link>

          {/* Showtime metadata */}
          <div className="text-center sm:text-left">
            <h2 className="text-sm font-black text-gray-900 flex items-center gap-2 uppercase">
              <span>{movie.title}</span>
              <span className="px-2 py-0.5 rounded text-[10px] bg-blue-100 text-[#034ea2] border border-blue-200 font-bold">
                {showtime.format}
              </span>
            </h2>
            <p className="text-[11px] text-gray-500 mt-0.5">
              {showtime.cinemaName} • {showtime.roomName} • Suất:{' '}
              <strong className="text-[#f26b38] font-bold">{showtime.time}</strong> ({showtime.date})
            </p>
          </div>

          {/* Timer Giữ Ghế Redis */}
          <div
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border font-mono text-xs font-bold transition-colors ${
              isUrgent
                ? 'bg-red-50 text-red-600 border-red-300 animate-pulse'
                : 'bg-orange-50 text-[#f26b38] border-orange-200'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Thời gian giữ ghế: {formatTime}</span>
          </div>
        </div>
      </div>

      {/* Expiry Warning Alert */}
      {isExpired && (
        <div className="max-w-xl mx-auto mt-6 px-4">
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center justify-between gap-3 shadow-sm">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
              <span>Đã hết thời gian giữ chỗ. Vui lòng chọn lại ghế để tiếp tục.</span>
            </div>
            <button
              type="button"
              onClick={resetTimer}
              className="px-3 py-1 rounded-md bg-[#f26b38] text-white font-bold hover:bg-[#d9531e] cursor-pointer text-xs shrink-0"
            >
              Chọn lại
            </button>
          </div>
        </div>
      )}

      {/* Cinema Room Layout Wrapper (Nền xám sạch, độ tương phản cao, dễ nhìn) */}
      <div className="max-w-5xl mx-auto px-4 mt-6">
        <div className="bg-[#f8f9fa] rounded-2xl p-6 sm:p-10 shadow-xs border border-gray-200/90 text-gray-900">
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
        </div>
      </div>

      {/* Floating Summary & Checkout Bar */}
      <BookingSummaryBar
        selectedSeats={selectedSeats}
        totalPrice={calculateTotal()}
        isDisabled={isExpired}
        onProceed={handleProceedToFnB}
      />

      {/* Modal F&B Combo Popup */}
      <FnBComboModal
        isOpen={showFnBModal}
        seatTotal={calculateTotal()}
        onClose={() => setShowFnBModal(false)}
        onConfirm={handleConfirmFnBAndCheckout}
      />

      {/* Mock Payment Modal */}
      <MockPaymentModal
        isOpen={showModal}
        bookingCode={bookingCode}
        movie={movie}
        showtime={showtime}
        selectedSeats={selectedSeats}
        selectedCombos={selectedCombos}
        totalPrice={grandTotalAmount || calculateTotal()}
        onClose={() => setShowModal(false)}
        onFinish={() => {
          setShowModal(false);
          navigate('/');
        }}
      />
    </div>
  );
}
