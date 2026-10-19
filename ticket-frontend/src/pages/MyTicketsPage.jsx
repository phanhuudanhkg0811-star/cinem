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
    <div className="min-h-screen pb-36 pt-6 bg-[#fdfdfd] text-[#333333]">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-gray-200 shadow-xs">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-xl bg-[#f26b38] flex items-center justify-center text-white shadow-md shadow-orange-500/20">
              <Ticket className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-black text-[#333333] uppercase">
                Vé Của Tôi
              </h1>
              <p className="text-xs text-gray-500 mt-0.5">
                Quản lý vé điện tử và mã QR xuất trình trực tiếp tại rạp CINEM
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={loadTickets}
              className="p-2.5 rounded-lg bg-gray-50 border border-gray-200 text-gray-600 hover:text-[#f26b38] hover:border-[#f26b38] transition-colors cursor-pointer"
              title="Làm mới"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <Link
              to="/"
              className="flex-1 sm:flex-none px-4 py-2 rounded-lg text-xs font-bold bg-[#f26b38] hover:bg-[#d9531e] text-white transition-colors text-center shadow-xs"
            >
              Đặt Vé Mới
            </Link>
          </div>
        </div>

        {/* Quick QR Alert for Nearest Upcoming Ticket */}
        {nextTicket && (
          <div className="bg-orange-50/70 border border-orange-200 rounded-xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-2.5 h-2.5 rounded-full bg-[#f26b38] animate-ping" />
              <div>
                <span className="text-xs font-black text-orange-950 uppercase">
                  Suất chiếu gần nhất: {nextTicket.movie?.title}
                </span>
                <p className="text-xs text-orange-800">
                  {nextTicket.showtime?.cinemaName} • {nextTicket.showtime?.time} ({nextTicket.showtime?.date}) • Ghế: {nextTicket.seats?.map(s => s.label).join(', ')}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSelectedTicketForQR(nextTicket)}
              className="px-4 py-2 rounded-lg bg-[#f26b38] hover:bg-[#d9531e] text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs shrink-0"
            >
              <span>Mở QR Soát Vé</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Tabs: Sắp chiếu vs Đã xem */}
        <div className="flex items-center gap-2 border-b border-gray-200 pb-2">
          <button
            type="button"
            onClick={() => setActiveTab('upcoming')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              activeTab === 'upcoming'
                ? 'bg-[#034ea2] text-white shadow-xs'
                : 'text-gray-600 hover:text-black hover:bg-gray-100'
            }`}
          >
            Vé Sắp Chiếu ({upcomingTickets.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('past')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              activeTab === 'past'
                ? 'bg-[#034ea2] text-white shadow-xs'
                : 'text-gray-600 hover:text-black hover:bg-gray-100'
            }`}
          >
            Lịch Sử Đã Xem ({pastTickets.length})
          </button>
        </div>

        {/* Ticket List */}
        {loading ? (
          <div className="text-center py-16 text-xs text-gray-500">
            Đang tải dữ liệu vé...
          </div>
        ) : displayedTickets.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-2xl border border-gray-200 p-8 space-y-3">
            <Ticket className="w-12 h-12 text-gray-300 mx-auto" />
            <h3 className="text-base font-bold text-gray-700">
              {activeTab === 'upcoming' ? 'Bạn chưa có vé sắp chiếu nào' : 'Bạn chưa có lịch sử xem phim'}
            </h3>
            <p className="text-xs text-gray-500 max-w-sm mx-auto">
              Hãy chọn ngay một bộ phim bom tấn yêu thích trên rạp CINEM để trải nghiệm âm thanh và hình ảnh sống động nhất.
            </p>
            <div className="pt-2">
              <Link
                to="/"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs font-bold bg-[#f26b38] text-white hover:bg-[#d9531e] transition-colors"
              >
                <Film className="w-4 h-4" />
                <span>Khám Phá Phim Đang Chiếu</span>
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-8 pb-16">
            {displayedTickets.map((ticket) => (
              <div key={ticket.id} className="transition-transform duration-200">
                <TicketCard
                  ticket={ticket}
                  onOpenQR={(t) => setSelectedTicketForQR(t)}
                />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* QR Modal */}
      {selectedTicketForQR && (
        <TicketQRModal
          ticket={selectedTicketForQR}
          onClose={() => setSelectedTicketForQR(null)}
        />
      )}
    </div>
  );
}
