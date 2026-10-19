import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Link } from 'react-router-dom';
import { Film, Users, DollarSign, TrendingUp, Calendar, Tv, Plus, Edit, Settings, Play, CheckCircle2, AlertCircle } from 'lucide-react';
import moviesData from '../../mock/movies.json';

export default function AdminDashboardPage() {
  const { currentUser } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');

  // Thống kê Box Office
  const stats = [
    { label: 'Doanh Thu Hôm Nay', value: '18.450.000 đ', change: '+14.2%', icon: DollarSign, color: 'text-emerald-600 bg-emerald-50' },
    { label: 'Tổng Vé Đã Bán', value: '216 Vé', change: '+8.5%', icon: Film, color: 'text-[#034ea2] bg-blue-50' },
    { label: 'Tỷ Lệ Lấp Đầy Ghế', value: '84.5%', change: '+5.1%', icon: Users, color: 'text-[#f26b38] bg-orange-50' },
    { label: 'Doanh Thu F&B Quầy', value: '6.820.000 đ', change: '+12.0%', icon: TrendingUp, color: 'text-purple-600 bg-purple-50' },
  ];

  // Trạng thái các phòng chiếu trực tiếp
  const halls = [
    {
      id: 1,
      name: 'Hall 01 • IMAX Laser',
      currentMovie: 'Dune: Hành Tinh Cát - Phần Hai',
      showtime: '19:30 - 21:45',
      occupied: 88,
      total: 100,
      status: 'Đang Chiếu Phim',
      statusColor: 'bg-emerald-500/20 text-emerald-700 border-emerald-300',
    },
    {
      id: 2,
      name: 'Hall 02 • Dolby Atmos',
      currentMovie: 'Mai',
      showtime: '20:00 - 22:10',
      occupied: 74,
      total: 100,
      status: 'Đang Soát Vé Cửa',
      statusColor: 'bg-blue-500/20 text-blue-700 border-blue-300',
    },
    {
      id: 3,
      name: 'Hall 03 • Standard Cinema',
      currentMovie: 'Quật Mộ Trùng Ma (Exhuma)',
      showtime: '20:45 - 22:55',
      occupied: 52,
      total: 100,
      status: 'Đang Mở Bán Vé',
      statusColor: 'bg-amber-500/20 text-amber-700 border-amber-300',
    },
  ];

  return (
    <div className="min-h-screen bg-[#f8f9fa] text-gray-800 py-8 px-4 sm:px-6 lg:px-8 select-none font-sans">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header Phòng Điều Hành Rạp */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-6 rounded-2xl bg-white border border-gray-200 shadow-sm">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-xl bg-purple-600 flex items-center justify-center text-white shadow-md shadow-purple-600/30">
              <Settings className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-black text-gray-900 uppercase tracking-tight">
                  Phòng Điều Hành Cụm Rạp (Cinema Control Room)
                </h1>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-purple-100 text-purple-800 border border-purple-200">
                  ADMIN CONSOLE
                </span>
              </div>
              <p className="text-xs text-gray-500 mt-0.5">
                Quản lý: <strong>{currentUser.name}</strong> • Đơn vị: <strong>{currentUser.meta?.department || 'Ban Quản Lý'}</strong>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/lobby"
              className="px-3.5 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-xs font-bold text-gray-700 transition-colors flex items-center gap-1.5"
            >
              <Tv className="w-4 h-4 text-[#034ea2]" />
              <span>Mở Màn Hình Sảnh TV</span>
            </Link>
          </div>
        </div>

        {/* 4 Chỉ Số Box Office Trọng Yếu */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {stats.map((item, idx) => {
            const Icon = item.icon;
            return (
              <div
                key={idx}
                className="p-5 rounded-2xl bg-white border border-gray-200/90 shadow-xs space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-gray-500">{item.label}</span>
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${item.color}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                </div>
                <div className="flex items-baseline justify-between">
                  <span className="text-xl font-black text-gray-900 font-mono tracking-tight">
                    {item.value}
                  </span>
                  <span className="text-xs font-bold text-emerald-600">{item.change}</span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Giám Sát Trực Tiếp 3 Phòng Chiếu (Live Hall Monitor) */}
        <div className="p-6 rounded-2xl bg-white border border-gray-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-gray-100">
            <div>
              <h3 className="text-sm font-black text-gray-900 uppercase tracking-wider">
                Giám Sát Phòng Chiếu Trực Tiếp (Live Hall Status)
              </h3>
              <p className="text-xs text-gray-500">Trạng thái phát phim và tỷ lệ lấp đầy ghế theo thời gian thực</p>
            </div>
            <span className="text-xs font-mono font-bold text-emerald-600 flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
              <span>3/3 PHÒNG HOẠT ĐỘNG</span>
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {halls.map((hall) => {
              const percent = Math.round((hall.occupied / hall.total) * 100);
              return (
                <div
                  key={hall.id}
                  className="p-4 rounded-xl bg-gray-50/80 border border-gray-200 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-black text-xs text-gray-900">{hall.name}</span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${hall.statusColor}`}>
                      {hall.status}
                    </span>
                  </div>

                  <div>
                    <h4 className="text-xs font-bold text-gray-800 truncate">{hall.currentMovie}</h4>
                    <span className="text-[11px] font-mono text-gray-500 block">Suất: {hall.showtime}</span>
                  </div>

                  {/* Thanh tiến trình lấp đầy ghế */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] font-semibold text-gray-600">
                      <span>Lấp đầy: {hall.occupied}/{hall.total} ghế</span>
                      <span className="font-bold font-mono text-[#034ea2]">{percent}%</span>
                    </div>
                    <div className="h-2 w-full bg-gray-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-[#034ea2] to-[#f26b38] rounded-full"
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Quản Lý Danh Mục Phim (Movie Catalog Management - Task 4.2 SDP) */}
        <div className="p-6 rounded-2xl bg-white border border-gray-200 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-gray-100">
            <div>
              <h3 className="text-sm font-black text-gray-900 uppercase tracking-wider">
                Quản Lý Danh Mục Phim Chiếu Rạp (Movie Catalog)
              </h3>
              <p className="text-xs text-gray-500">Cập nhật thông tin phim, định dạng chiếu và độ tuổi</p>
            </div>

            <button
              type="button"
              onClick={() => alert('Mở form thêm phim bom tấn mới vào hệ thống rạp CINEM')}
              className="px-4 py-2 rounded-xl bg-[#034ea2] hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Thêm Phim Mới</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 text-gray-500 uppercase font-mono text-[10px] border-b border-gray-200">
                <tr>
                  <th className="p-3">Phim</th>
                  <th className="p-3">Thời Lượng</th>
                  <th className="p-3">Thể Loại</th>
                  <th className="p-3">Định Dạng</th>
                  <th className="p-3">Đánh Giá</th>
                  <th className="p-3">Trạng Thái</th>
                  <th className="p-3 text-right">Thao Tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 font-medium">
                {moviesData.map((m) => (
                  <tr key={m.id} className="hover:bg-gray-50/80 transition-colors">
                    <td className="p-3 font-bold text-gray-900 flex items-center gap-2.5">
                      <img
                        src={m.posterUrl}
                        alt={m.title}
                        className="w-8 h-11 object-cover rounded shadow-xs shrink-0"
                      />
                      <span className="truncate max-w-[200px]">{m.title}</span>
                    </td>
                    <td className="p-3 font-mono">{m.duration} phút</td>
                    <td className="p-3 text-gray-600 truncate max-w-[140px]">{m.genres.join(', ')}</td>
                    <td className="p-3">
                      <span className="px-2 py-0.5 rounded bg-gray-100 font-mono font-bold text-[10px]">
                        {m.formats.join(' • ')}
                      </span>
                    </td>
                    <td className="p-3 font-bold text-amber-600 font-mono">⭐ {m.rating}</td>
                    <td className="p-3">
                      <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                        Đang Khởi Chiếu
                      </span>
                    </td>
                    <td className="p-3 text-right">
                      <button
                        type="button"
                        onClick={() => alert(`Chỉnh sửa cấu hình phim: ${m.title}`)}
                        className="p-1.5 rounded-lg hover:bg-gray-200 text-gray-600 transition-colors cursor-pointer"
                        title="Chỉnh sửa"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
