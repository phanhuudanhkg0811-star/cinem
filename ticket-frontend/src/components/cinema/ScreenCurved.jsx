import { Tv } from 'lucide-react';

export default function ScreenCurved() {
  return (
    <div className="relative max-w-2xl mx-auto px-4 pt-4 pb-8 text-center select-none">
      {/* Projector Light Beam Simulation */}
      <div
        className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-4/5 h-20 opacity-30"
        style={{
          background: 'radial-gradient(ellipse at top, rgba(3, 78, 162, 0.4) 0%, rgba(242, 107, 56, 0.15) 40%, transparent 75%)',
          filter: 'blur(16px)',
        }}
      />

      {/* Curved Screen Arch Bar */}
      <div className="relative z-10 max-w-xl mx-auto">
        <div className="h-2 w-full bg-gradient-to-r from-transparent via-[#034ea2] via-[#f26b38] to-transparent rounded-full shadow-md shadow-blue-500/20 mb-3" />
        
        {/* Screen Badge */}
        <div className="inline-flex items-center gap-2 px-4 py-1 rounded-full bg-white border border-gray-200 text-gray-700 shadow-xs">
          <Tv className="w-3.5 h-3.5 text-[#034ea2]" />
          <span className="text-[11px] font-black tracking-widest uppercase">
            MÀN HÌNH CHIẾU • SCREEN
          </span>
        </div>
      </div>
    </div>
  );
}
