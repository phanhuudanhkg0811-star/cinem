export default function ScreenCurved() {
  return (
    <div className="relative max-w-3xl mx-auto px-4 pt-8 pb-6 text-center">
      {/* Subtle projector beam reflection */}
      <div
        className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-96 h-16 opacity-20"
        style={{
          background: 'radial-gradient(ellipse at top, rgba(229, 9, 20, 0.5) 0%, transparent 70%)',
          filter: 'blur(12px)',
        }}
      />

      {/* Curved Screen Line */}
      <div className="relative z-10 max-w-xl mx-auto">
        <div className="h-1.5 w-full bg-gradient-to-r from-transparent via-red-600 to-transparent rounded-full mb-3 opacity-90 shadow-sm shadow-red-900/40" />
        <span className="text-[10px] tracking-[0.3em] uppercase text-zinc-400 font-semibold">
          MÀN HÌNH
        </span>
      </div>
    </div>
  );
}
