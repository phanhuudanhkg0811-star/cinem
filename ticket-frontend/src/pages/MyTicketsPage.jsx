import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Ticket, Film, Clock, RefreshCw, ChevronRight } from 'lucide-react';
import bookingService from '../services/bookingService';
import TicketCard from '../components/tickets/TicketCard';
import TicketQRModal from '../components/tickets/TicketQRModal';

export default function MyTicketsPage() {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('upcoming');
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
    <div className="min-h-screen pb-24 pt-6 bg-[#0b0c0e] text-zinc-100">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-[#12141a] p-5 rounded-xl border border-white/[0.08]">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-lg bg-red-600 flex items-center justify-center text-white shadow-sm">
              <Ticket className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg sm:text-xl font-bold text-white">
                Vé Của Tôi
              </h1>
              <p className="text-xs text-zinc-400 mt-0.5">
                Quản lý vé điện tử và mã QR xuất trình tại rạp chiếu
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={loadTickets}
              className="p-2 rounded-lg bg-[#1a1d26] border border-white/[0.08] text-zinc-400 hover:text-white transition-colors cursor-pointer"
              title="Làm mới"
            >
              <RefreshCw className="w-4 h-4" />
            </button>

            <Link
              to="/"
              className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold bg-red-600 text-white hover:bg-red-500 transition-colors"
            >
              <Film className="w-3.5 h-3.5" />
              <span>Đặt Vé Mới</span>
            </Link>
          </div>
        </div>

        {/* Thông báo suất chiếu sắp tới */}
        {nextTicket && (
          <div className="p-3.5 rounded-xl bg-[#151822] border border-white/[0.08] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-md bg-red-950/80 text-red-500 border border-red-900/40 flex items-center justify-center flex-shrink-0">
                <Clock className="w-4 h-4" />
              </div>
              <div className="text-xs">
                <span className="text-zinc-400">Suất chiếu kế tiếp:</span>{' '}
                <strong className="text-white">{nextTicket.movie?.title}</strong> •{' '}
                <span className="text-zinc-300">{nextTicket.showtime?.cinemaName}</span> lúc{' '}
                <strong className="text-amber-400 font-mono">{nextTicket.showtime?.time}</strong>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSelectedTicketForQR(nextTicket)}
              className="text-xs font-semibold text-red-400 hover:text-red-300 flex items-center gap-1 cursor-pointer self-end sm:self-auto"
            >
              <span>Xem Mã QR</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Tabs: Sắp Chiếu / Lịch Sử */}
        <div className="flex items-center gap-2 border-b border-white/[0.08] pb-2">
          <button
            type="button"
            onClick={() => setActiveTab('upcoming')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-colors flex items-center gap-2 cursor-pointer ${
              activeTab === 'upcoming'
                ? 'bg-red-600 text-white'
                : 'text-zinc-400 hover:text-white hover:bg-white/[0.04]'
            }`}
          >
            <span>Vé Sắp Chiếu</span>
            <span className="px-1.5 py-0.5 rounded text-[10px] bg-black/40 text-white">
              {upcomingTickets.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('past')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-colors flex items-center gap-2 cursor-pointer ${
              activeTab === 'past'
                ? 'bg-red-600 text-white'
                : 'text-zinc-400 hover:text-white hover:bg-white/[0.04]'
            }`}
          >
            <span>Lịch Sử Đã Xem</span>
            <span className="px-1.5 py-0.5 rounded text-[10px] bg-black/40 text-white">
              {pastTickets.length}
            </span>
          </button>
        </div>

        {/* Danh sách vé */}
        {loading ? (
          <div className="py-16 text-center text-zinc-500 text-xs">
            Đang tải dữ liệu vé...
          </div>
        ) : displayedTickets.length === 0 ? (
          <div className="bg-[#12141a] p-12 rounded-xl border border-white/[0.06] text-center space-y-3">
            <Ticket className="w-10 h-10 text-zinc-600 mx-auto" />
            <div>
              <h3 className="text-sm font-bold text-white">Chưa có vé nào</h3>
              <p className="text-xs text-zinc-400 mt-0.5">
                Bạn chưa có vé nào trong mục này.
              </p>
            </div>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold bg-red-600 text-white hover:bg-red-500 transition-colors"
            >
              <span>Xem Phim Đang Chiếu</span>
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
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

      {/* Modal QR Code */}
      <TicketQRModal
        isOpen={Boolean(selectedTicketForQR)}
        ticket={selectedTicketForQR}
        onClose={() => setSelectedTicketForQR(null)}
      />
    </div>
  );
}
