import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { MessageSquare, X, Send, User, Film } from 'lucide-react';

export default function CinemBotWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [inputMessage, setInputMessage] = useState('');
  const [messages, setMessages] = useState([
    {
      id: 1,
      sender: 'bot',
      text: 'Xin chào! Tôi có thể hỗ trợ bạn tìm phim hot, tra cứu giá vé IMAX hoặc suất chiếu hôm nay.',
      time: 'Vừa xong',
    },
  ]);
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);

  const quickPrompts = [
    'Phim nào đang hot nhất?',
    'Giá vé phòng IMAX Laser?',
    'Quy định đổi trả vé?',
  ];

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  const handleSendMessage = (textToSend) => {
    const text = textToSend || inputMessage;
    if (!text.trim()) return;

    const userMsg = {
      id: Date.now(),
      sender: 'user',
      text: text.trim(),
      time: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!textToSend) setInputMessage('');
    setIsTyping(true);

    setTimeout(() => {
      let botResponse = 'Hiện tại phim "Dune: Hành Tinh Cát - Phần 2" đang có nhiều suất chiếu IMAX Laser nhất tại rạp Landmark 81. Bạn có thể chọn vé nhanh ở trang chủ.';

      if (text.includes('giá') || text.includes('vé') || text.includes('IMAX')) {
        botResponse = 'Giá vé phòng IMAX Laser tại rạp dao động từ 130.000đ (ghế thường) đến 160.000đ (ghế VIP). Ghế đôi Sweetbox có giá 290.000đ/cặp.';
      } else if (text.includes('đổi') || text.includes('trả') || text.includes('quy định')) {
        botResponse = 'Vé đã thanh toán thành công có thể đổi suất chiếu trước giờ phim bắt đầu ít nhất 60 phút qua quầy Chăm Sóc Khách Hàng tại rạp.';
      }

      const botMsg = {
        id: Date.now() + 1,
        sender: 'bot',
        text: botResponse,
        time: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, botMsg]);
      setIsTyping(false);
    }, 600);
  };

  return (
    <div className="fixed bottom-6 right-6 z-50">
      {/* Chat Window */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 15 }}
            transition={{ duration: 0.2 }}
            className="w-[320px] sm:w-[360px] h-[450px] mb-3 bg-[#13151c] rounded-xl border border-white/10 shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="px-4 py-3 border-b border-white/[0.08] bg-[#181a24] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-red-600 text-white flex items-center justify-center font-bold text-xs">
                  C
                </div>
                <div>
                  <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                    Trợ Lý CINEM
                  </h4>
                  <p className="text-[10px] text-zinc-400">Hỗ trợ thông tin rạp chiếu 24/7</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1 rounded text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Messages */}
            <div className="flex-1 p-3.5 overflow-y-auto space-y-2.5 text-xs">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex gap-2 ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[80%] p-2.5 rounded-lg leading-relaxed ${
                      m.sender === 'user'
                        ? 'bg-red-600 text-white'
                        : 'bg-[#1b1e2a] text-zinc-200 border border-white/[0.06]'
                    }`}
                  >
                    <p>{m.text}</p>
                    <span className="block text-[9px] text-right mt-1 opacity-50 font-mono">
                      {m.time}
                    </span>
                  </div>
                </div>
              ))}

              {isTyping && (
                <div className="text-zinc-500 text-xs italic pl-2">
                  Đang kiểm tra dữ liệu rạp...
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Quick Prompts */}
            <div className="px-3 py-2 border-t border-white/[0.06] bg-[#101218] flex gap-1.5 overflow-x-auto scrollbar-none">
              {quickPrompts.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => handleSendMessage(q)}
                  className="whitespace-nowrap px-2.5 py-1 rounded-md text-[10px] font-medium bg-[#1e2230] text-zinc-300 hover:text-white border border-white/5 transition-colors cursor-pointer"
                >
                  {q}
                </button>
              ))}
            </div>

            {/* Input Bar */}
            <div className="p-2.5 border-t border-white/[0.08] bg-[#14161f] flex items-center gap-2">
              <input
                type="text"
                placeholder="Nhập câu hỏi..."
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                className="flex-1 bg-[#1c1f2b] border border-zinc-700/60 rounded-lg px-3 py-1.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-red-600 transition-colors"
              />
              <button
                type="button"
                onClick={() => handleSendMessage()}
                disabled={!inputMessage.trim()}
                className="p-2 rounded-lg bg-red-600 text-white hover:bg-red-500 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="p-3 rounded-xl bg-[#14161f] text-white border border-white/10 hover:border-red-600/60 shadow-xl flex items-center gap-2 cursor-pointer transition-colors"
        title="Trợ lý CINEM"
      >
        {isOpen ? (
          <X className="w-4 h-4 text-zinc-300" />
        ) : (
          <>
            <MessageSquare className="w-4 h-4 text-red-500" />
            <span className="hidden sm:inline text-xs font-semibold text-zinc-200">Hỗ Trợ</span>
          </>
        )}
      </button>
    </div>
  );
}
