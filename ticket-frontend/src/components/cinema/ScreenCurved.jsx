export default function ScreenCurved() {
  return (
    <div className="relative max-w-4xl mx-auto px-4 pt-6 pb-4 text-center overflow-hidden">
      {/* ================= CINEMA PROJECTOR LIGHT BEAM (ACETERNITY STYLE) ================= */}
      <div
        className="pointer-events-none absolute -top-12 left-1/2 -translate-x-1/2 w-[520px] h-36 opacity-35"
        style={{
          background: 'conic-gradient(from 180deg at 50% 0%, rgba(244, 63, 94, 0.45) 0deg, transparent 45deg, transparent 315deg, rgba(244, 63, 94, 0.45) 360deg)',
          filter: 'blur(16px)',
        }}
      />

      {/* Ambient glow reflection */}
      <div className="pointer-events-none absolute top-4 left-1/2 -translate-x-1/2 w-80 h-10 bg-rose-500/25 blur-2xl rounded-full" />

      {/* Curved Screen Border */}
      <div className="relative z-10">
        <div className="cinema-screen-curved max-w-2xl mx-auto mb-2" />
        <div className="flex items-center justify-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-ping" />
          <span className="text-[11px] tracking-[0.3em] uppercase text-slate-400 font-bold font-mono">
            MÀN HÌNH CHÍNH (SCREEN)
          </span>
          <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-ping" />
        </div>
      </div>
    </div>
  );
}
