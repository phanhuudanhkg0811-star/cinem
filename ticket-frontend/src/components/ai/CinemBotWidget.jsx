import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, MessageCircle, X, Send, Bot, User, Film } from 'lucide-react';

export default function CinemBotWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [inputMessage, setInputMessage] = useState('');
  const [messages, setMessages] = useState([
    {
      id: 1,
      sender: 'bot',
      text: 'Xin chào! Tôi là CinemBot AI trợ lý điện ảnh. Bạn muốn tìm phim theo thể loại, tra cứu suất chiếu hay giá vé phòng IMAX?',
      time: 'Vừa xong',
    },
  ]);
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);

  const quickPrompts = [
    'Phim nào hot nhất cuối tuần này?',
    'Giá vé phòng IMAX Laser bao nhiêu?',
    'Chính sách đổi vé rạp CINEM?',
  ];

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  const handleSendMessage = (textToSend) => {
    const text = textToSend || inputMessage;
    if (!text.trim()) return;

    // Thêm tin nhắn của User
    const userMsg = {
      id: Date.now(),
      sender: 'user',
      text: text.trim(),
      time: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!textToSend) setInputMessage('');
    setIsTyping(true);

    // Mô phỏng AI Gemini RAG sinh câu trả lời (Chuẩn bị nối API ở Sprint 3)
    setTimeout(() => {
      let botResponse = 'Hiện tại bộ phim bom tấn "Dune: Hành Tinh Cát - Phần 2" đang có điểm đánh giá cao nhất (8.9/10) với suất chiếu IMAX 2D lúc 18:45 tại rạp Landmark 81. Bạn có muốn đặt vé suất này không?';

      if (text.includes('giá') || text.includes('vé') || text.includes('IMAX')) {
        botResponse = 'Giá vé phòng IMAX Laser tại CINEM dao động từ 120.000đ (ghế thường) đến 150.000đ (ghế VIP). Ghế đôi Sweetbox có giá 280.000đ/cặp bao gồm bắp nước.';
      } else if (text.includes('đổi') || text.includes('chính sách')) {
        botResponse = 'Theo quy định của rạp CINEM, vé đã thanh toán có thể đổi suất chiếu trước giờ phim bắt đầu ít nhất 60 phút qua tổng đài 1900 6868 hoặc trực tiếp tại quầy CSKH.';
      }

      const botMsg = {
        id: Date.now() + 1,
        sender: 'bot',
        text: botResponse,
        time: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, botMsg]);
      setIsTyping(false);
    }, 800);
  };

  return (
    <div className="fixed bottom-20 sm:bottom-6 right-4 sm:right-6 z-50">
      {/* ================= CHAT WINDOW POPUP ================= */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.88, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.88, y: 20 }}
            transition={{ type: 'spring', damping: 25, stiffness: 350 }}
            className="w-[330px] sm:w-[380px] h-[480px] mb-3 glass-panel rounded-3xl border border-purple-500/30 bg-slate-900/95 shadow-2xl flex flex-col overflow-hidden backdrop-blur-2xl"
          >
            {/* Header */}
            <div className="px-5 py-3.5 border-b border-white/10 bg-gradient-to-r from-purple-950/60 to-rose-950/40 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-purple-600 to-rose-500 flex items-center justify-center text-white shadow-md shadow-purple-600/30">
                  <Bot className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white flex items-center gap-1.5">
                    CinemBot AI
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  </h4>
                  <p className="text-[10px] text-purple-300 font-medium">Google Gemini RAG • Không ảo giác</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Messages Body */}
            <div className="flex-1 p-4 overflow-y-auto space-y-3 text-xs scrollbar-thin scrollbar-thumb-slate-700">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex gap-2 ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  {m.sender === 'bot' && (
                    <div className="w-6 h-6 rounded-lg bg-purple-600/30 border border-purple-500/40 text-purple-300 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <Bot className="w-3.5 h-3.5" />
                    </div>
                  )}

                  <div
                    className={`max-w-[78%] p-3 rounded-2xl leading-relaxed ${
                      m.sender === 'user'
                        ? 'bg-rose-600 text-white rounded-br-xs shadow-md shadow-rose-600/20'
                        : 'bg-slate-800/90 text-slate-200 border border-white/10 rounded-bl-xs'
                    }`}
                  >
                    <p>{m.text}</p>
                    <span className="block text-[9px] text-right mt-1 opacity-60 font-mono">
                      {m.time}
                    </span>
                  </div>

                  {m.sender === 'user' && (
                    <div className="w-6 h-6 rounded-lg bg-rose-600/30 border border-rose-500/40 text-rose-300 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <User className="w-3.5 h-3.5" />
                    </div>
                  )}
                </div>
              ))}

              {isTyping && (
                <div className="flex items-center gap-2 text-slate-400 text-xs italic pl-8">
                  <span className="w-1.5 h-1.5 rounded-full bg-purple-400 animate-ping" />
                  CinemBot đang tra cứu dữ liệu rạp...
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Quick Prompt Pills */}
            <div className="px-3 py-2 border-t border-white/5 bg-slate-950/50 flex gap-1.5 overflow-x-auto scrollbar-none">
              {quickPrompts.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => handleSendMessage(q)}
                  className="whitespace-nowrap px-2.5 py-1 rounded-full text-[10px] font-medium bg-purple-500/10 hover:bg-purple-500/20 text-purple-300 border border-purple-500/20 transition-colors"
                >
                  {q}
                </button>
              ))}
            </div>

            {/* Input bar */}
            <div className="p-3 border-t border-white/10 bg-slate-950/80 flex items-center gap-2">
              <input
                type="text"
                placeholder="Hỏi về phim, giá vé, suất chiếu..."
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                className="flex-1 bg-slate-900 border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-purple-500 transition-colors"
              />
              <button
                type="button"
                onClick={() => handleSendMessage()}
                disabled={!inputMessage.trim()}
                className="p-2 rounded-xl bg-purple-600 text-white hover:bg-purple-500 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ================= FLOATING ACTION BUTTON (AURORA GLOW) ================= */}
      <motion.button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.92 }}
        className="relative group p-3.5 rounded-2xl bg-gradient-to-tr from-purple-600 via-rose-600 to-amber-500 text-white shadow-xl shadow-purple-600/40 flex items-center justify-center cursor-pointer"
        title="Trợ lý ảo CinemBot AI"
      >
        {/* Glowing Pulse Ring */}
        <span className="absolute -inset-1 rounded-2xl bg-gradient-to-r from-purple-600 to-rose-600 opacity-70 blur-md group-hover:opacity-100 transition-opacity animate-pulse" />

        <div className="relative flex items-center gap-2">
          {isOpen ? (
            <X className="w-5 h-5 text-white" />
          ) : (
            <>
              <Sparkles className="w-5 h-5 text-white animate-spin" style={{ animationDuration: '4s' }} />
              <span className="hidden sm:inline text-xs font-bold tracking-wide">CinemBot AI</span>
            </>
          )}
        </div>
      </motion.button>
    </div>
  );
}
