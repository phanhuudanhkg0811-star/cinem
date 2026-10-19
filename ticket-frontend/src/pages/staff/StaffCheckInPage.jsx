import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { motion, AnimatePresence } from 'motion/react';
import { QrCode, CheckCircle2, AlertTriangle, XCircle, Search, Users, Sparkles, RefreshCw, Volume2, ShieldCheck, Camera } from 'lucide-react';
import bookingService from '../../services/bookingService';

export default function StaffCheckInPage() {
  const { currentUser } = useAuth();
  const [ticketInput, setTicketInput] = useState('');
  const [scanResult, setScanResult] = useState(null);
  const [scannedHistory, setScannedHistory] = useState([]);
  const [isScanning, setIsScanning] = useState(false);
  const [ticketsList, setTicketsList] = useState([]);

  // Load tickets data
  useEffect(() => {
    async function load() {
      const data = await bookingService.getMyTickets();
      setTicketsList(data);
    }
    load();
  }, []);

  // Web Audio API Synthesizer Beep (Phát âm thanh tít chuẩn rạp khi quét)
  const playBeep = (isSuccess) => {
    try {
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();

      osc.type = isSuccess ? 'sine' : 'sawtooth';
      osc.frequency.setValueAtTime(isSuccess ? 880 : 220, audioCtx.currentTime); // 880Hz (A5) for success, 220Hz (A3) for error
      gain.gain.setValueAtTime(0.2, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.25);

      osc.connect(gain);
      gain.connect(audioCtx.destination);

      osc.start();
      osc.stop(audioCtx.currentTime + 0.25);
    } catch (e) {
      console.warn('Audio API unavailable', e);
    }
  };

  const processScan = (code) => {
    const trimmed = (code || '').trim().toUpperCase();
    if (!trimmed) return;

    setIsScanning(true);

    setTimeout(() => {
      setIsScanning(false);
      // Tìm vé trong danh sách
      const found = ticketsList.find((t) => t.bookingCode?.toUpperCase() === trimmed);

      if (!found) {
        playBeep(false);
        const result = {
          status: 'NOT_FOUND',
          code: trimmed,
          timestamp: new Date().toLocaleTimeString('vi-VN'),
          message: 'Mã vé không tồn tại trên hệ thống máy chủ CINEM.',
        };
        setScanResult(result);
        setScannedHistory((prev) => [result, ...prev.slice(0, 9)]);
        return;
      }

      // Kiểm tra trạng thái đã soát vé trong LocalStorage
      const storageKey = `cinem_ticket_torn_${found.bookingCode}`;
      const isAlreadyTorn = localStorage.getItem(storageKey) === 'true';

      if (isAlreadyTorn) {
        playBeep(false);
        const result = {
          status: 'ALREADY_USED',
          code: found.bookingCode,
          movieTitle: found.movie?.title,
          seats: found.seats?.map((s) => s.label).join(', '),
          roomName: found.showtime?.roomName,
          time: found.showtime?.time,
          timestamp: new Date().toLocaleTimeString('vi-VN'),
          message: 'CẢNH BÁO: Vé này đã được soát trước đó! Nghi vấn quay đầu vé.',
        };
        setScanResult(result);
        setScannedHistory((prev) => [result, ...prev.slice(0, 9)]);
      } else {
        // Soát vé thành công -> Lưu trạng thái
        playBeep(true);
        try {
          localStorage.setItem(storageKey, 'true');
        } catch (e) {
          console.warn('Lỗi lưu trạng thái vé', e);
        }

        const result = {
          status: 'SUCCESS',
          code: found.bookingCode,
          movieTitle: found.movie?.title,
          seats: found.seats?.map((s) => s.label).join(', '),
          roomName: found.showtime?.roomName,
          time: found.showtime?.time,
          format: found.showtime?.format || '2D',
          grandTotal: found.grandTotal,
          timestamp: new Date().toLocaleTimeString('vi-VN'),
          message: 'VÉ HỢP LỆ • MỜI KHÁCH HÀNG VÀO PHÒNG CHIẾU',
        };
        setScanResult(result);
        setScannedHistory((prev) => [result, ...prev.slice(0, 9)]);
      }
    }, 400);
  };

  const resetAllScans = () => {
    ticketsList.forEach((t) => {
      localStorage.removeItem(`cinem_ticket_torn_${t.bookingCode}`);
    });
    setScanResult(null);
    setScannedHistory([]);
    alert('Đã khôi phục toàn bộ vé mẫu về trạng thái Chưa Soát Vé để bạn test lại!');
  };

  return (
    <div className="min-h-screen bg-[#0d1017] text-white py-8 px-4 sm:px-6 lg:px-8 select-none font-sans">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Top Header: Trạm soát vé nhân viên */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-5 rounded-2xl bg-[#161a24] border border-gray-800 shadow-xl">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-[#034ea2] to-blue-600 flex items-center justify-center text-white shadow-lg shadow-blue-900/30">
              <QrCode className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg sm:text-xl font-black text-white uppercase tracking-tight">
                  Cổng Soát Vé Cửa Phòng Chiếu
                </h1>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                  ONLINE
                </span>
              </div>
              <p className="text-xs text-gray-400 mt-0.5">
                Nhân viên: <strong>{currentUser.name}</strong> • Vị trí: <strong>{currentUser.meta?.station || 'Cửa Rạp 01'}</strong>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={resetAllScans}
              className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold text-gray-300 transition-colors cursor-pointer flex items-center gap-1.5"
              title="Reset toàn bộ vé để test lại"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Reset Dữ Liệu Test</span>
            </button>
          </div>
        </div>

        {/* Main Grid: Viewfinder Camera Bên Trái & Bảng Kết Quả / Lịch Sử Bên Phải */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Cột Trái: Camera Scanner Viewfinder (7 Cột) */}
          <div className="lg:col-span-7 space-y-5">
            <div className="relative rounded-2xl bg-black border border-gray-800 overflow-hidden shadow-2xl p-6 flex flex-col items-center justify-center min-h-[380px]">
              {/* Giả lập khung ngắm Scanner Camera */}
              <div className="relative w-64 h-64 sm:w-72 sm:h-72 border-2 border-dashed border-blue-400/60 rounded-3xl flex items-center justify-center overflow-hidden bg-blue-950/20">
                {/* 4 Góc ngắm target laser */}
                <div className="absolute top-2 left-2 w-6 h-6 border-t-4 border-l-4 border-[#034ea2] rounded-tl-lg" />
                <div className="absolute top-2 right-2 w-6 h-6 border-t-4 border-r-4 border-[#034ea2] rounded-tr-lg" />
                <div className="absolute bottom-2 left-2 w-6 h-6 border-b-4 border-l-4 border-[#034ea2] rounded-bl-lg" />
                <div className="absolute bottom-2 right-2 w-6 h-6 border-b-4 border-r-4 border-[#034ea2] rounded-br-lg" />

                {/* Laser scan line animation */}
                <motion.div
                  animate={{ y: [-110, 110] }}
                  transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                  className="w-full h-1 bg-gradient-to-r from-transparent via-cyan-400 to-transparent shadow-[0_0_15px_#22d3ee] pointer-events-none"
                />

                <div className="text-center p-4 z-10 pointer-events-none">
                  <Camera className="w-10 h-10 text-blue-400/60 mx-auto mb-2" />
                  <span className="text-xs font-mono font-bold text-blue-300 block">
                    ĐƯA MÃ QR VÉ VÀO KHUNG NGẮM
                  </span>
                  <span className="text-[10px] text-gray-500 font-mono">
                    Tự động nhận diện &lt; 1 giây
                  </span>
                </div>
              </div>

              {/* Nút bấm kiểm thử quét nhanh các vé mẫu */}
              <div className="w-full mt-6 space-y-2">
                <span className="text-[11px] font-bold text-gray-400 block text-center uppercase tracking-wider">
                  Bấm Để Thử Quét Các Tình Huống:
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => processScan(ticketsList[0]?.bookingCode || 'CNM-928174')}
                    className="py-2.5 px-3 rounded-xl bg-emerald-600/30 hover:bg-emerald-600/50 border border-emerald-500/40 text-emerald-300 text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Quét Vé Hợp Lệ</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => processScan(ticketsList[1]?.bookingCode || 'CNM-228926')}
                    className="py-2.5 px-3 rounded-xl bg-amber-600/30 hover:bg-amber-600/50 border border-amber-500/40 text-amber-300 text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <AlertTriangle className="w-4 h-4" />
                    <span>Quét Lại Vé (Trùng)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => processScan('CNM-FAKE999')}
                    className="py-2.5 px-3 rounded-xl bg-red-600/30 hover:bg-red-600/50 border border-red-500/40 text-red-300 text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <XCircle className="w-4 h-4" />
                    <span>Quét Vé Giả Mạo</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Ô nhập mã vé thủ công (khi camera bị mờ/khách đọc mã) */}
            <div className="p-4 rounded-xl bg-[#161a24] border border-gray-800 flex items-center gap-3">
              <Search className="w-4 h-4 text-gray-400 shrink-0" />
              <input
                type="text"
                value={ticketInput}
                onChange={(e) => setTicketInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    processScan(ticketInput);
                    setTicketInput('');
                  }
                }}
                placeholder="Nhập mã vé thủ công (ví dụ: CNM-928174, CNM-228926)..."
                className="flex-1 bg-transparent text-xs text-white placeholder-gray-500 focus:outline-none uppercase font-mono font-bold"
              />
              <button
                type="button"
                onClick={() => {
                  processScan(ticketInput);
                  setTicketInput('');
                }}
                className="px-4 py-2 rounded-lg bg-[#034ea2] hover:bg-blue-600 text-white text-xs font-black uppercase tracking-wider transition-colors cursor-pointer"
              >
                Xác Thực
              </button>
            </div>
          </div>

          {/* Cột Phải: Bảng Kết Quả Soát Vé & Lịch Sử (5 Cột) */}
          <div className="lg:col-span-5 space-y-5">
            {/* Hộp kết quả quét tức thì */}
            <div className="p-5 rounded-2xl bg-[#161a24] border border-gray-800 shadow-xl min-h-[220px] flex flex-col justify-center">
              <span className="text-[10px] font-mono font-bold text-gray-400 uppercase tracking-widest block mb-2">
                KẾT QUẢ SOÁT VÉ GẦN NHẤT
              </span>

              {scanResult ? (
                <AnimatePresence mode="wait">
                  <motion.div
                    key={scanResult.code + scanResult.timestamp}
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className={`p-4 rounded-xl border ${
                      scanResult.status === 'SUCCESS'
                        ? 'bg-emerald-950/40 border-emerald-500/60 text-emerald-200'
                        : scanResult.status === 'ALREADY_USED'
                        ? 'bg-amber-950/40 border-amber-500/60 text-amber-200'
                        : 'bg-red-950/40 border-red-500/60 text-red-200'
                    }`}
                  >
                    <div className="flex items-center justify-between pb-2 border-b border-white/10">
                      <div className="flex items-center gap-2">
                        {scanResult.status === 'SUCCESS' && <CheckCircle2 className="w-5 h-5 text-emerald-400" />}
                        {scanResult.status === 'ALREADY_USED' && <AlertTriangle className="w-5 h-5 text-amber-400" />}
                        {scanResult.status === 'NOT_FOUND' && <XCircle className="w-5 h-5 text-red-400" />}
                        <span className="font-mono font-black text-sm text-white">
                          {scanResult.code}
                        </span>
                      </div>
                      <span className="text-[10px] font-mono text-gray-400">
                        {scanResult.timestamp}
                      </span>
                    </div>

                    <div className="pt-3 space-y-1 text-xs">
                      {scanResult.movieTitle && (
                        <p className="font-black text-base text-white uppercase">
                          {scanResult.movieTitle}
                        </p>
                      )}
                      {scanResult.roomName && (
                        <p className="text-gray-300">
                          Phòng: <strong>{scanResult.roomName}</strong> • Suất: <strong>{scanResult.time}</strong>
                        </p>
                      )}
                      {scanResult.seats && (
                        <p className="font-black text-[#f26b38] text-sm">
                          Vị Trí Ghế: {scanResult.seats}
                        </p>
                      )}
                      <p className="font-bold pt-1 text-xs">{scanResult.message}</p>
                    </div>
                  </motion.div>
                </AnimatePresence>
              ) : (
                <div className="text-center py-8 text-xs text-gray-500 space-y-1">
                  <ShieldCheck className="w-8 h-8 text-gray-600 mx-auto" />
                  <p>Chưa có lượt quét nào trong phiên hiện tại.</p>
                  <p className="text-[11px] text-gray-600">Bấm một trong các nút quét mẫu bên trái để thử nghiệm.</p>
                </div>
              )}
            </div>

            {/* Nhật ký soát vé gần đây */}
            <div className="p-5 rounded-2xl bg-[#161a24] border border-gray-800 shadow-xl space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-gray-800">
                <span className="text-xs font-black uppercase text-gray-300 tracking-wider">
                  Lịch Sử Soát Vé Tại Cổng
                </span>
                <span className="text-[10px] font-mono text-gray-500">
                  {scannedHistory.length} Lượt
                </span>
              </div>

              {scannedHistory.length === 0 ? (
                <p className="text-xs text-gray-500 text-center py-4">
                  Lịch sử lượt quét sẽ hiển thị tại đây...
                </p>
              ) : (
                <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                  {scannedHistory.map((item, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 rounded-lg bg-black/40 border border-gray-800 flex items-center justify-between text-xs"
                    >
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono font-bold text-white">{item.code}</span>
                          <span
                            className={`px-1.5 py-0.2 rounded text-[9px] font-black uppercase ${
                              item.status === 'SUCCESS'
                                ? 'bg-emerald-500/20 text-emerald-400'
                                : item.status === 'ALREADY_USED'
                                ? 'bg-amber-500/20 text-amber-400'
                                : 'bg-red-500/20 text-red-400'
                            }`}
                          >
                            {item.status}
                          </span>
                        </div>
                        <span className="text-[10px] text-gray-400 block truncate max-w-[200px]">
                          {item.movieTitle || 'Không xác định'}
                        </span>
                      </div>
                      <span className="text-[10px] font-mono text-gray-500">
                        {item.timestamp}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
