import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ChevronLeft, Clock, ShieldCheck, AlertCircle, CheckCircle2, Ticket, QrCode } from 'lucide-react';
import showtimesData from '../mock/showtimes.json';
import moviesData from '../mock/movies.json';
import { generateSeatMap } from '../mock/seatGenerator';

export default function SeatSelectionPage() {
  const { showtimeId } = useParams();
  const navigate = useNavigate();

  // Find showtime & movie
  const showtime = showtimesData.find((st) => st.id === showtimeId) || showtimesData[0];
  const movie = moviesData.find((m) => m.id === showtime.movieId) || moviesData[0];

  // Seats state
  const [seatMap, setSeatMap] = useState([]);
  const [selectedSeats, setSelectedSeats] = useState([]);

  // Redis 5-minute countdown simulation (300 seconds)
  const [timeLeft, setTimeLeft] = useState(300);
  const [isExpired, setIsExpired] = useState(false);

  // Mock payment success modal
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [ticketBookingCode, setTicketBookingCode] = useState('');

  // Initialize seat map
  useEffect(() => {
    const seats = generateSeatMap(showtime.id);
    setSeatMap(seats);
  }, [showtime.id]);

  // Countdown timer effect
  useEffect(() => {
    if (timeLeft <= 0) {
      setIsExpired(true);
      setSelectedSeats([]);
      return;
    }

    const timer = setInterval(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [timeLeft]);

  // Format countdown mm:ss
  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  // Toggle seat selection
  const handleSeatClick = (seat) => {
    if (seat.status === 'booked' || seat.status === 'locked' || isExpired) {
      return;
    }

    const isAlreadySelected = selectedSeats.some((s) => s.id === seat.id);

    if (isAlreadySelected) {
      setSelectedSeats(selectedSeats.filter((s) => s.id !== seat.id));
    } else {
      if (selectedSeats.length >= 8) {
        alert('Mỗi lần giao dịch được chọn tối đa 8 ghế để đảm bảo an toàn phòng vé!');
        return;
      }
      setSelectedSeats([...selectedSeats, seat]);
    }
  };

  // Price calculations
  const calculateTotal = () => {
    return selectedSeats.reduce((sum, seat) => {
      if (seat.type === 'couple') return sum + showtime.priceCouple;
      if (seat.type === 'vip') return sum + showtime.priceVip;
      return sum + showtime.priceStandard;
    }, 0);
  };

  // Handle Mock Payment Checkout
  const handleProceedCheckout = () => {
    if (selectedSeats.length === 0) return;
    const randomCode = 'CNM-' + Math.floor(100000 + Math.random() * 900000);
    setTicketBookingCode(randomCode);
    setShowSuccessModal(true);
  };

  return (
    <div className="min-h-screen pb-36 text-slate-100">
      {/* ================= HEADER BAR ================= */}
      <div className="glass-panel border-b border-white/10 sticky top-16 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
          <Link
            to={`/movies/${movie.id}`}
            className="flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-white"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Đổi Suất Chiếu</span>
          </Link>

          {/* Showtime info pill */}
          <div className="text-center sm:text-left">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <span>{movie.title}</span>
              <span className="px-2 py-0.5 rounded text-[10px] bg-rose-500/20 text-rose-300 border border-rose-500/30">
                {showtime.format}
              </span>
            </h2>
            <p className="text-[11px] text-slate-400">
              {showtime.cinemaName} • {showtime.roomName} • Suất: <strong className="text-white">{showtime.time}</strong> ({showtime.date})
            </p>
          </div>

          {/* Countdown timer */}
          <div className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border font-mono text-xs font-bold transition-all ${
            timeLeft < 60
              ? 'bg-red-500/20 text-red-400 border-red-500/50 animate-bounce'
              : 'bg-amber-500/10 text-amber-300 border-amber-500/30'
          }`}>
            <Clock className="w-3.5 h-3.5" />
            <span>Giữ ghế: {formatTime(timeLeft)}</span>
          </div>
        </div>
      </div>

      {/* Expired Notification */}
      {isExpired && (
        <div className="max-w-xl mx-auto mt-6 px-4">
          <div className="p-4 rounded-2xl bg-red-950/80 border border-red-500/40 text-red-200 text-xs flex items-center gap-3">
            <AlertCircle className="w-5 h-5 flex-shrink-0 text-red-400" />
            <div className="flex-1">
              <strong>Hết thời gian giữ chỗ!</strong> Hệ thống Redis đã tự động nhả ghế để đảm bảo công bằng cho khách hàng khác.
            </div>
            <button
              type="button"
              onClick={() => {
                setTimeLeft(300);
                setIsExpired(false);
              }}
              className="px-3 py-1 rounded-lg bg-red-600 text-white font-bold hover:bg-red-500"
            >
              Chọn lại
            </button>
          </div>
        </div>
      )}

      {/* ================= SCREEN VISUALIZATION ================= */}
      <div className="max-w-5xl mx-auto px-4 pt-10 text-center">
        <div className="cinema-screen-curved max-w-2xl mx-auto mb-2" />
        <span className="text-[11px] tracking-[0.25em] uppercase text-slate-400 font-bold">
          MÀN HÌNH CHÍNH (SCREEN)
        </span>
      </div>

      {/* ================= SEAT MAP GRID ================= */}
      <div className="max-w-4xl mx-auto px-4 mt-8 overflow-x-auto pb-6">
        <div className="min-w-[620px] flex flex-col items-center gap-2.5">
          {/* Rows A to G (Single seats) */}
          {['A', 'B', 'C', 'D', 'E', 'F', 'G'].map((rowLetter) => {
            const rowSeats = seatMap.filter((s) => s.row === rowLetter);
            const isVipRow = ['D', 'E', 'F', 'G'].includes(rowLetter);

            return (
              <div key={rowLetter} className="flex items-center gap-2">
                {/* Row label left */}
                <span className="w-5 text-xs font-bold text-slate-400 font-mono text-center">
                  {rowLetter}
                </span>

                {/* Seat buttons */}
                <div className="flex items-center gap-1.5 sm:gap-2">
                  {rowSeats.map((seat) => {
                    const isSelected = selectedSeats.some((s) => s.id === seat.id);
                    const isBooked = seat.status === 'booked';
                    const isLocked = seat.status === 'locked';

                    let seatStyle = 'bg-slate-800/90 text-slate-300 border-white/10 hover:border-white/40 hover:bg-slate-700';

                    if (isVipRow) {
                      seatStyle = 'bg-amber-950/40 text-amber-200 border-amber-500/30 hover:border-amber-400 hover:bg-amber-900/60';
                    }

                    if (isSelected) {
                      seatStyle = 'bg-rose-600 text-white border-rose-400 shadow-md shadow-rose-600/50 scale-105';
                    } else if (isBooked) {
                      seatStyle = 'bg-slate-950 text-slate-600 border-white/5 cursor-not-allowed opacity-40';
                    } else if (isLocked) {
                      seatStyle = 'bg-amber-500/20 text-amber-500 border-amber-500/30 cursor-not-allowed opacity-75 animate-pulse';
                    }

                    return (
                      <button
                        key={seat.id}
                        type="button"
                        disabled={isBooked || isLocked || isExpired}
                        onClick={() => handleSeatClick(seat)}
                        className={`w-7 h-7 sm:w-8 sm:h-8 rounded-lg text-[10px] sm:text-xs font-bold font-mono border transition-all flex items-center justify-center ${seatStyle}`}
                        title={
                          isBooked
                            ? `Ghế ${seat.id} (Đã bán)`
                            : isLocked
                            ? `Ghế ${seat.id} (Đang được giữ chỗ)`
                            : `Ghế ${seat.id} (${seat.type === 'vip' ? 'VIP' : 'Thường'})`
                        }
                      >
                        {seat.number}
                      </button>
                    );
                  })}
                </div>

                {/* Row label right */}
                <span className="w-5 text-xs font-bold text-slate-400 font-mono text-center">
                  {rowLetter}
                </span>
              </div>
            );
          })}

          {/* Row H (Couple seats) */}
          <div className="mt-4 pt-3 border-t border-white/5 flex items-center gap-2">
            <span className="w-5 text-xs font-bold text-rose-400 font-mono text-center">
              H
            </span>

            <div className="flex items-center gap-2 sm:gap-3">
              {seatMap
                .filter((s) => s.row === 'H')
                .map((seat) => {
                  const isSelected = selectedSeats.some((s) => s.id === seat.id);
                  const isBooked = seat.status === 'booked';
                  const isLocked = seat.status === 'locked';

                  let seatStyle = 'bg-rose-950/30 text-rose-300 border-rose-500/30 hover:border-rose-400 hover:bg-rose-900/50';

                  if (isSelected) {
                    seatStyle = 'bg-rose-600 text-white border-rose-400 shadow-md shadow-rose-600/50 scale-105';
                  } else if (isBooked) {
                    seatStyle = 'bg-slate-950 text-slate-600 border-white/5 cursor-not-allowed opacity-40';
                  }

                  return (
                    <button
                      key={seat.id}
                      type="button"
                      disabled={isBooked || isLocked || isExpired}
                      onClick={() => handleSeatClick(seat)}
                      className={`w-16 sm:w-20 h-8 rounded-lg text-[10px] font-bold font-mono border transition-all flex items-center justify-center gap-1 ${seatStyle}`}
                      title={`Ghế Đôi Sweetbox ${seat.label}`}
                    >
                      <span>💑 {seat.number}</span>
                    </button>
                  );
                })}
            </div>

            <span className="w-5 text-xs font-bold text-rose-400 font-mono text-center">
              H
            </span>
          </div>
        </div>
      </div>

      {/* ================= SEAT LEGEND ================= */}
      <div className="max-w-3xl mx-auto px-4 mt-6">
        <div className="glass-panel rounded-2xl p-4 border border-white/5 flex flex-wrap items-center justify-center gap-4 sm:gap-6 text-xs text-slate-300">
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded-md bg-slate-800 border border-white/10" />
            <span>Ghế Thường ({(showtime.priceStandard / 1000).toFixed(0)}k)</span>
          </div>

          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded-md bg-amber-950/60 border border-amber-500/50 text-amber-400" />
            <span>Ghế VIP ({(showtime.priceVip / 1000).toFixed(0)}k)</span>
          </div>

          <div className="flex items-center gap-2">
            <div className="w-7 h-5 rounded-md bg-rose-950/50 border border-rose-500/50 text-rose-400" />
            <span>Ghế Đôi ({(showtime.priceCouple / 1000).toFixed(0)}k)</span>
          </div>

          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded-md bg-rose-600 border border-rose-400" />
            <span>Đang Chọn</span>
          </div>

          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded-md bg-slate-950 border border-white/5 opacity-50" />
            <span>Đã Bán</span>
          </div>

          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded-md bg-amber-500/20 border border-amber-500/40 animate-pulse" />
            <span>Đang Giữ (Redis)</span>
          </div>
        </div>
      </div>

      {/* ================= FLOATING CHECKOUT BAR ================= */}
      <div className="fixed bottom-0 left-0 right-0 z-40 glass-panel border-t border-white/10 bg-slate-950/95 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-col sm:flex-row items-center justify-between gap-3">
          {/* Selected seats info */}
          <div className="flex items-center gap-4">
            <div>
              <span className="text-[11px] text-slate-400 block">Ghế đã chọn ({selectedSeats.length}):</span>
              <div className="text-sm font-bold text-white flex flex-wrap gap-1 mt-0.5">
                {selectedSeats.length === 0 ? (
                  <span className="text-slate-500 italic">Vui lòng bấm chọn ghế trên sơ đồ</span>
                ) : (
                  selectedSeats.map((s) => (
                    <span key={s.id} className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 font-mono text-xs border border-rose-500/30">
                      {s.label}
                    </span>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Total & Action */}
          <div className="flex items-center gap-5 w-full sm:w-auto justify-between sm:justify-end">
            <div className="text-right">
              <span className="text-[11px] text-slate-400 block">Tạm tính:</span>
              <span className="text-xl sm:text-2xl font-black text-rose-400">
                {calculateTotal().toLocaleString('vi-VN')} đ
              </span>
            </div>

            <button
              type="button"
              disabled={selectedSeats.length === 0 || isExpired}
              onClick={handleProceedCheckout}
              className="flex items-center gap-2 px-6 py-3 rounded-xl font-bold text-sm bg-rose-600 text-white hover:bg-rose-500 active:scale-95 transition-all shadow-lg shadow-rose-600/40 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Ticket className="w-4 h-4" />
              <span>Tiếp Tục Thanh Toán</span>
            </button>
          </div>
        </div>
      </div>

      {/* ================= MOCK PAYMENT SUCCESS MODAL ================= */}
      {showSuccessModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fadeIn">
          <div className="relative w-full max-w-md bg-slate-900 border border-white/10 rounded-3xl p-6 sm:p-8 shadow-2xl text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <div>
              <h3 className="text-xl font-extrabold text-white">Đặt Vé & Giữ Chỗ Thành Công!</h3>
              <p className="text-xs text-slate-400 mt-1">
                Giả lập thanh toán hoàn tất (Mock Payment Fallback - NFR NF-R3)
              </p>
            </div>

            {/* Ticket Card */}
            <div className="p-4 rounded-2xl bg-slate-950/80 border border-white/5 text-left text-xs space-y-2 font-mono">
              <div className="flex justify-between border-b border-white/5 pb-2">
                <span className="text-slate-400">Mã đặt vé:</span>
                <span className="font-bold text-rose-400">{ticketBookingCode}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Phim:</span>
                <span className="font-bold text-white text-right">{movie.title}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Suất chiếu:</span>
                <span className="text-white">{showtime.time} • {showtime.date}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Rạp & Phòng:</span>
                <span className="text-white">{showtime.cinemaName} ({showtime.roomName})</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Vị trí ghế:</span>
                <span className="font-bold text-emerald-400">
                  {selectedSeats.map((s) => s.label).join(', ')}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-white/5 font-bold">
                <span className="text-slate-300">Tổng thanh toán:</span>
                <span className="text-rose-400 text-sm">{calculateTotal().toLocaleString('vi-VN')} đ</span>
              </div>
            </div>

            {/* QR Code Illustration */}
            <div className="p-3 bg-white rounded-xl inline-block mx-auto shadow-inner">
              <div className="w-32 h-32 bg-slate-900 rounded flex flex-col items-center justify-center text-white">
                <QrCode className="w-16 h-16 text-rose-500 mb-1" />
                <span className="text-[9px] font-mono text-slate-300">QR CHECK-IN 1s</span>
              </div>
            </div>

            <p className="text-[11px] text-slate-400">
              Mã vé QR đã được lưu vào hệ thống. Bạn có thể xuất trình trực tiếp tại cổng soát vé.
            </p>

            <button
              type="button"
              onClick={() => {
                setShowSuccessModal(false);
                navigate('/');
              }}
              className="w-full py-3 rounded-xl font-bold text-sm bg-rose-600 text-white hover:bg-rose-500 transition-colors"
            >
              Về Trang Chủ
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
