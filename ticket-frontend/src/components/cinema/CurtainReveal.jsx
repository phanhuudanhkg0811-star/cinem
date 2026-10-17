import { motion } from 'motion/react';

export default function CurtainReveal({ children }) {
  return (
    <div className="relative w-full h-full overflow-hidden">
      {/* Cánh rèm trái (Left Velvet Curtain) */}
      <motion.div
        initial={{ x: '0%' }}
        animate={{ x: '-100%' }}
        transition={{ duration: 0.9, ease: [0.77, 0, 0.175, 1], delay: 0.15 }}
        className="absolute top-0 bottom-0 left-0 w-1/2 z-30 pointer-events-none bg-gradient-to-r from-[#6b0f1a] via-[#851422] to-[#4d0b13] shadow-2xl border-r-2 border-amber-400/40"
        style={{
          backgroundImage: 'repeating-linear-gradient(90deg, rgba(0,0,0,0.2) 0px, rgba(0,0,0,0.2) 12px, transparent 12px, transparent 24px)',
        }}
      >
        {/* Dải viền tua rua vàng rạp cổ điển */}
        <div className="absolute right-0 top-0 bottom-0 w-2 bg-gradient-to-b from-amber-300 via-amber-500 to-amber-400 shadow-sm" />
      </motion.div>

      {/* Cánh rèm phải (Right Velvet Curtain) */}
      <motion.div
        initial={{ x: '0%' }}
        animate={{ x: '100%' }}
        transition={{ duration: 0.9, ease: [0.77, 0, 0.175, 1], delay: 0.15 }}
        className="absolute top-0 bottom-0 right-0 w-1/2 z-30 pointer-events-none bg-gradient-to-l from-[#6b0f1a] via-[#851422] to-[#4d0b13] shadow-2xl border-l-2 border-amber-400/40"
        style={{
          backgroundImage: 'repeating-linear-gradient(90deg, rgba(0,0,0,0.2) 0px, rgba(0,0,0,0.2) 12px, transparent 12px, transparent 24px)',
        }}
      >
        {/* Dải viền tua rua vàng rạp cổ điển */}
        <div className="absolute left-0 top-0 bottom-0 w-2 bg-gradient-to-b from-amber-300 via-amber-500 to-amber-400 shadow-sm" />
      </motion.div>

      {/* Nội dung sân khấu bên trong */}
      <div className="relative z-10 w-full h-full">
        {children}
      </div>
    </div>
  );
}
