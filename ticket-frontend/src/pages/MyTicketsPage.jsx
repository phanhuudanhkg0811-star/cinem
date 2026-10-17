import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Ticket, Film, Clock, Sparkles, AlertCircle, RefreshCw, ChevronRight } from 'lucide-react';
import bookingService from '../services/bookingService';
import TicketCard from '../components/tickets/TicketCard';
import TicketQRModal from '../components/tickets/TicketQRModal';

export default function MyTicketsPage() {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('upcoming'); // 'upcoming' | 'past'
  const [selectedTicketForQR, setSelectedTicketForQR] = useState(null);

  const loadTickets = async () => {
    setLoading(true);
    try {
      const data = await bookingService.getMyTickets();
      setTickets(data);
    } catch (err) {
      console.error('Lỗi tải danh sách vé', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTickets();
  }, []);

  const upcomingTickets = tickets.filter((t) => t.isUpcoming !== false);
  const pastTickets = tickets.filter((t) => t.isUpcoming === false);

  const displayedTickets = activeTab === 'upcoming' ? upcomingTickets : pastTickets;
  const nextTicket = upcomingTickets[0];

  return (
    <div className="min-h-screen pb-24 pt-6 text-slate-100">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Header Ví Vé */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 glass-panel p-6 rounded-3xl border border-white/10">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-rose-600 to-amber-500 flex items-center justify-center text-white shadow-lg shadow-rose-600/30">
              <Ticket className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-black text-white flex items-center gap-2">
                <span>Ví Vé Điện Tử (E-Ticket)</span>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/30">
                  Chuẩn Rạp CINEM
                </span>
              </h1>
              <p className="text-xs text-slate-400 mt-0.5">
                Quét mã QR 1 giây tại cổng soát vé, không cần xếp hàng đổi vé giấy
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            <button
              type="button"
              onClick={loadTickets}
              className="p-2.5 rounded-xl bg-slate-900 border border-white/10 text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              title="Làm mới danh sách vé"
            >
              <RefreshCw className="w-4 h-4" />
            </button>

            <Link
              to="/"
              className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold bg-rose-600 text-white hover:bg-rose-500 active:scale-95 transition-all shadow-md shadow-rose-600/30"
            >
              <Film className="w-4 h-4" />
              <span>Đặt Thêm Vé Mới</span>
            </Link>
          </div>
        </div>

        {/* Thông báo suất chiếu sắp diễn ra gần nhất */}
        {nextTicket && (
          <div className="p-4 rounded-2xl bg-gradient-to-r from-rose-950/60 via-slate-900/90 to-purple-950/60 border border-rose-500/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-lg shadow-rose-950/30">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-rose-500/20 text-rose-400 flex items-center justify-center flex-shrink-0 animate-pulse">
                <Clock className="w-5 h-5" />
              </div>
              <div className="text-xs">
                <span className="text-rose-400 font-bold block sm:inline mr-2">
                  🔔 Suất chiếu sắp tới của bạn:
                </span>
                <span className="text-white font-bold">{nextTicket.movie?.title}</span> •{' '}
                <span className="text-slate-300">{nextTicket.showtime?.cinemaName}</span> lúc{' '}
                <strong className="text-amber-400">{nextTicket.showtime?.time}</strong>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSelectedTicketForQR(nextTicket)}
              className="text-xs font-bold text-rose-400 hover:text-rose-300 flex items-center gap-1 self-end sm:self-auto cursor-pointer"
            >
              <span>Xem QR Ngay</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* 2 Tab: Vé Sắp Chiếu & Lịch Sử */}
        <div className="flex items-center gap-2 border-b border-white/10 pb-2">
          <button
            type="button"
            onClick={() => setActiveTab('upcoming')}
            className={`px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'upcoming'
                ? 'bg-rose-600 text-white shadow-md shadow-rose-600/30'
                : 'text-slate-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <span>Vé Sắp Chiếu</span>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                activeTab === 'upcoming' ? 'bg-black/30 text-white' : 'bg-slate-800 text-slate-300'
              }`}
            >
              {upcomingTickets.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('past')}
            className={`px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'past'
                ? 'bg-rose-600 text-white shadow-md shadow-rose-600/30'
                : 'text-slate-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <span>Lịch Sử Đã Xem</span>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                activeTab === 'past' ? 'bg-black/30 text-white' : 'bg-slate-800 text-slate-300'
              }`}
            >
              {pastTickets.length}
            </span>
          </button>
        </div>

        {/* Danh sách vé */}
        {loading ? (
          <div className="py-20 text-center text-slate-400 text-sm">
            Đang tải dữ liệu ví vé điện tử...
          </div>
        ) : displayedTickets.length === 0 ? (
          <div className="glass-panel p-12 rounded-3xl border border-white/10 text-center space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-slate-800 flex items-center justify-center text-slate-400 mx-auto">
              <Ticket className="w-8 h-8" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-bold text-white">Chưa có vé trong mục này</h3>
              <p className="text-xs text-slate-400">
                Hãy chọn một bộ phim bom tấn yêu thích và trải nghiệm đặt vé online tiện lợi!
              </p>
            </div>
            <Link
              to="/"
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-bold bg-rose-600 text-white hover:bg-rose-500 shadow-md shadow-rose-600/30"
            >
              <Film className="w-4 h-4" />
              <span>Khám Phá Phim Đang Chiếu</span>
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {displayedTickets.map((ticket) => (
              <TicketCard
                key={ticket.bookingCode}
                ticket={ticket}
                onOpenQR={(t) => setSelectedTicketForQR(t)}
              />
            ))}
          </div>
        )}
      </div>

      {/* Modal phóng to mã QR để quét tại rạp */}
      <TicketQRModal
        isOpen={Boolean(selectedTicketForQR)}
        ticket={selectedTicketForQR}
        onClose={() => setSelectedTicketForQR(null)}
      />
    </div>
  );
}
