import { X } from 'lucide-react';
import CurtainReveal from './cinema/CurtainReveal';

export default function TrailerModal({ movie, onClose }) {
  if (!movie) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-4xl bg-black border border-gray-800 rounded-2xl overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-3.5 border-b border-gray-800 bg-[#12141c]">
          <div>
            <h3 className="text-base font-black text-white flex items-center gap-2 uppercase tracking-wide">
              <span className="w-2 h-2 rounded-full bg-[#f26b38] animate-ping" />
              Trailer Phim: {movie.title}
            </h3>
            <p className="text-xs text-gray-400 font-medium">{movie.originalTitle} • {movie.duration} Phút</p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Video Embed with Velvet Curtain Reveal Transition (Idea 1.2) */}
        <div className="relative aspect-video w-full bg-black overflow-hidden">
          <CurtainReveal>
            <iframe
              src={`https://www.youtube.com/embed/${movie.trailerYoutubeId}?autoplay=1&rel=0`}
              title={`Trailer ${movie.title}`}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="w-full h-full border-0"
            />
          </CurtainReveal>
        </div>
      </div>
    </div>
  );
}
