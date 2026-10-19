import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';

/**
 * Cinematic Velvet Curtain Component
 * Mô phỏng rèm nhung sân khấu rạp chiếu phim với nếp gấp 3D dập nổi,
 * yếm rèm vòm sò (scalloped pelmet) và tua rua vàng hoàng gia (gold tassel fringe).
 * Khi kéo rèm xong, rèm top và cánh rèm tự động xóa bỏ hoàn toàn để không che khuất màn hình video.
 */
export default function CurtainReveal({ children, isFullPage = false, isLoading = false, onRevealed }) {
  // Trạng thái đã kéo rèm xong hoàn toàn -> xóa bỏ rèm top và dọn dẹp overlay
  const [isFullyOpen, setIsFullyOpen] = useState(false);

  useEffect(() => {
    if (!isLoading) {
      const timer = setTimeout(() => {
        setIsFullyOpen(true);
        if (onRevealed) onRevealed();
      }, 1200);
      return () => clearTimeout(timer);
    } else {
      setIsFullyOpen(false);
    }
  }, [isLoading, onRevealed]);

  // Render dải nếp gấp nhung 3D cho mỗi cánh rèm
  const renderVelvetPleats = (isLeft) => (
    <div className="absolute inset-0 w-full h-full flex overflow-hidden pointer-events-none">
      {[...Array(12)].map((_, i) => (
        <div
          key={i}
          className="flex-1 h-full"
          style={{
            background: isLeft
              ? 'linear-gradient(90deg, #38070d 0%, #7d111d 30%, #9e1524 50%, #540c14 80%, #260509 100%)'
              : 'linear-gradient(90deg, #260509 0%, #540c14 20%, #9e1524 50%, #7d111d 70%, #38070d 100%)',
            boxShadow: 'inset 0 0 10px rgba(0,0,0,0.5)',
          }}
        />
      ))}
    </div>
  );

  return (
    <div className={`relative overflow-hidden ${isFullPage ? 'fixed inset-0 z-50 bg-[#0a0608]' : 'w-full h-full'}`}>
      {/* ================= CÁNH RÈM TRÁI (LEFT VELVET DRAPE) ================= */}
      {!isFullyOpen && (
        <motion.div
          initial={{ x: '0%', scaleX: 1, opacity: 1 }}
          animate={isLoading ? { x: '0%', scaleX: 1, opacity: 1 } : { x: '-95%', scaleX: 0.15, opacity: 0 }}
          transition={{ duration: 1.1, ease: [0.77, 0, 0.175, 1], delay: 0.2 }}
          style={{ transformOrigin: 'left center' }}
          className="absolute top-0 bottom-0 left-0 w-[52%] z-30 pointer-events-none shadow-[10px_0_35px_rgba(0,0,0,0.85)] border-r border-amber-500/60"
        >
          {renderVelvetPleats(true)}

          {/* Nếp bóng đổ sâu & nếp nhung ánh sáng */}
          <div className="absolute inset-0 bg-gradient-to-r from-black/60 via-transparent to-black/40 pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-black/70 pointer-events-none" />

          {/* Dải viền tua rua vàng mép rèm (Gold Tassel Trim) */}
          <div className="absolute right-0 top-0 bottom-0 w-2.5 bg-gradient-to-b from-amber-300 via-yellow-500 to-amber-600 shadow-lg flex flex-col justify-around items-center">
            {[...Array(16)].map((_, i) => (
              <div key={i} className="w-1.5 h-1.5 rounded-full bg-amber-200/90 shadow-xs" />
            ))}
          </div>

          {/* Dây buộc rèm vàng (Gold Tieback Cord) */}
          <div className="absolute top-1/2 left-4 -translate-y-1/2 flex items-center gap-1 opacity-90">
            <div className="w-3 h-14 rounded-full bg-gradient-to-b from-amber-300 via-amber-500 to-amber-700 shadow-md border border-amber-200/50" />
          </div>
        </motion.div>
      )}

      {/* ================= CÁNH RÈM PHẢI (RIGHT VELVET DRAPE) ================= */}
      {!isFullyOpen && (
        <motion.div
          initial={{ x: '0%', scaleX: 1, opacity: 1 }}
          animate={isLoading ? { x: '0%', scaleX: 1, opacity: 1 } : { x: '95%', scaleX: 0.15, opacity: 0 }}
          transition={{ duration: 1.1, ease: [0.77, 0, 0.175, 1], delay: 0.2 }}
          style={{ transformOrigin: 'right center' }}
          className="absolute top-0 bottom-0 right-0 w-[52%] z-30 pointer-events-none shadow-[-10px_0_35px_rgba(0,0,0,0.85)] border-l border-amber-500/60"
        >
          {renderVelvetPleats(false)}

          {/* Nếp bóng đổ sâu & nếp nhung ánh sáng */}
          <div className="absolute inset-0 bg-gradient-to-l from-black/60 via-transparent to-black/40 pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-black/70 pointer-events-none" />

          {/* Dải viền tua rua vàng mép rèm (Gold Tassel Trim) */}
          <div className="absolute left-0 top-0 bottom-0 w-2.5 bg-gradient-to-b from-amber-300 via-yellow-500 to-amber-600 shadow-lg flex flex-col justify-around items-center">
            {[...Array(16)].map((_, i) => (
              <div key={i} className="w-1.5 h-1.5 rounded-full bg-amber-200/90 shadow-xs" />
            ))}
          </div>

          {/* Dây buộc rèm vàng (Gold Tieback Cord) */}
          <div className="absolute top-1/2 right-4 -translate-y-1/2 flex items-center gap-1 opacity-90">
            <div className="w-3 h-14 rounded-full bg-gradient-to-b from-amber-300 via-amber-500 to-amber-700 shadow-md border border-amber-200/50" />
          </div>
        </motion.div>
      )}

      {/* ================= YẾM RÈM VÒM SÒ TRÊN CÙNG (THEATRE PELMET / VALANCE) ================= */}
      {/* Tự động kéo lên và xóa bỏ hoàn toàn sau khi mở rèm (Không giữ lại che màn hình) */}
      <AnimatePresence>
        {!isFullyOpen && (
          <motion.div
            initial={{ y: '0%', opacity: 1 }}
            animate={isLoading ? { y: '0%', opacity: 1 } : { y: '-105%', opacity: 0 }}
            exit={{ y: '-105%', opacity: 0 }}
            transition={{ duration: 0.8, ease: [0.77, 0, 0.175, 1], delay: 0.15 }}
            className="absolute top-0 left-0 right-0 h-9 sm:h-12 z-40 pointer-events-none overflow-hidden flex shadow-lg"
          >
            {[...Array(8)].map((_, i) => (
              <div
                key={i}
                className="flex-1 h-full relative"
                style={{
                  background: 'radial-gradient(ellipse at 50% -20%, #a81726 0%, #630c16 65%, #2e050a 100%)',
                  borderBottom: '2.5px solid #d4af37',
                  borderRadius: '0 0 50% 50% / 0 0 100% 100%',
                  boxShadow: '0 4px 10px rgba(0,0,0,0.6)',
                  margin: '0 -2px',
                }}
              >
                {/* Tua rua hạt vàng bên dưới chân vòm yếm rèm */}
                <div className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-amber-400 shadow-sm border border-amber-200" />
              </div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* ================= BIỂU TƯỢNG CINEM TRONG LÚC ĐÓNG RÈM (NẾU ĐANG CHỜ) ================= */}
      <AnimatePresence>
        {isLoading && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.15 }}
            transition={{ duration: 0.4 }}
            className="absolute inset-0 z-35 flex flex-col items-center justify-center pointer-events-none"
          >
            <div className="px-6 py-4 rounded-2xl bg-black/70 backdrop-blur-md border border-amber-400/40 text-center shadow-2xl">
              <div className="flex items-baseline justify-center tracking-tight font-black text-3xl sm:text-4xl">
                <span className="text-[#034ea2] drop-shadow-[0_0_12px_rgba(3,78,162,0.8)]">CIN</span>
                <span className="text-[#f26b38] drop-shadow-[0_0_12px_rgba(242,107,56,0.8)]">EM</span>
              </div>
              <p className="text-[11px] font-bold text-amber-300 uppercase tracking-widest mt-1">
                Đang Mở Màn Suất Chiếu...
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ================= SÂN KHẤU NỘI DUNG (STAGE CONTENT) ================= */}
      <div className="relative z-10 w-full h-full">
        {children}
      </div>
    </div>
  );
}
