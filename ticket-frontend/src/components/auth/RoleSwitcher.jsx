import { useState } from 'react';
import { useAuth, PERSONAS } from '../../context/AuthContext';
import { motion, AnimatePresence } from 'motion/react';
import { Shield, User, Popcorn, QrCode, Crown, Check, ChevronUp, ChevronDown, Sparkles } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function RoleSwitcher() {
  const { currentUser, switchPersona } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const navigate = useNavigate();

  const handleSelectRole = (roleKey) => {
    switchPersona(roleKey);
    setIsOpen(false);
    const targetPersona = PERSONAS[roleKey];
    setToastMessage(`Đã chuyển sang vai trò: ${targetPersona.title} (${targetPersona.name})`);
    setTimeout(() => setToastMessage(''), 3000);

    // Chuyển hướng thông minh theo vai trò
    if (roleKey === 'STAFF_CHECKIN') {
      navigate('/staff/check-in');
    } else if (roleKey === 'STAFF_POS') {
      navigate('/staff/pos');
    } else if (roleKey === 'ADMIN') {
      navigate('/admin');
    } else {
      navigate('/');
    }
  };

  const getRoleIcon = (role) => {
    switch (role) {
      case 'CUSTOMER':
        return <User className="w-4 h-4 text-[#f26b38]" />;
      case 'STAFF_POS':
        return <Popcorn className="w-4 h-4 text-emerald-600" />;
      case 'STAFF_CHECKIN':
        return <QrCode className="w-4 h-4 text-[#034ea2]" />;
      case 'ADMIN':
        return <Crown className="w-4 h-4 text-purple-600" />;
      default:
        return <Shield className="w-4 h-4" />;
    }
  };

  return (
    <>
      {/* Toast thông báo chuyển vai trò */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 30, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="fixed bottom-24 right-6 z-50 px-4 py-2.5 rounded-xl bg-gray-900/95 backdrop-blur-md text-white text-xs font-bold border border-white/10 shadow-2xl flex items-center gap-2 pointer-events-none"
          >
            <Sparkles className="w-4 h-4 text-amber-400 shrink-0 animate-spin" style={{ animationDuration: '3s' }} />
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Role Switcher Dock */}
      <div className="fixed bottom-6 right-6 z-40 select-none">
        <AnimatePresence>
          {isOpen && (
            <motion.div
              initial={{ opacity: 0, y: 15, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 15, scale: 0.95 }}
              transition={{ duration: 0.2 }}
              className="mb-3 w-80 sm:w-96 rounded-2xl bg-white border border-gray-200/90 shadow-2xl p-4 space-y-3"
            >
              <div className="flex items-center justify-between pb-2 border-b border-gray-100">
                <div className="flex items-center gap-2">
                  <Shield className="w-4 h-4 text-[#034ea2]" />
                  <span className="text-xs font-black uppercase tracking-wider text-gray-900">
                    Phân Quyền Hệ Thống CINEM
                  </span>
                </div>
                <span className="text-[10px] font-mono font-bold text-gray-400 bg-gray-100 px-2 py-0.5 rounded">
                  4 Personas
                </span>
              </div>

              <p className="text-[11px] text-gray-500 leading-tight">
                Nhấp 1-Click để chuyển nhanh vai trò kiểm thử giao diện & nghiệp vụ theo tài liệu SDP:
              </p>

              {/* Danh sách 4 Personas */}
              <div className="space-y-1.5">
                {Object.entries(PERSONAS).map(([key, p]) => {
                  const isSelected = currentUser.role === p.role;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => handleSelectRole(key)}
                      className={`w-full p-2.5 rounded-xl flex items-center justify-between text-left transition-all cursor-pointer border ${
                        isSelected
                          ? 'bg-blue-50/70 border-[#034ea2] shadow-xs'
                          : 'bg-white hover:bg-gray-50 border-gray-200/80'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={p.avatar}
                          alt={p.name}
                          className="w-9 h-9 rounded-full object-cover shrink-0 border border-gray-200"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-extrabold text-xs text-gray-900 truncate">
                              {p.name}
                            </span>
                            <span className={`px-1.5 py-0.2 rounded text-[9px] font-black uppercase ${p.badgeColor}`}>
                              {p.role}
                            </span>
                          </div>
                          <span className="text-[11px] text-gray-500 block truncate">
                            {p.title} • <strong className="text-gray-700">{p.tag}</strong>
                          </span>
                        </div>
                      </div>

                      {isSelected ? (
                        <div className="w-5 h-5 rounded-full bg-[#034ea2] text-white flex items-center justify-center shrink-0">
                          <Check className="w-3 h-3 stroke-[3]" />
                        </div>
                      ) : (
                        <div className="w-5 h-5 rounded-full border border-gray-300 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="pt-1 text-[10px] text-gray-400 text-center font-mono">
                * Tự động điều hướng và đồng bộ menu theo vai trò được chọn
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Nút Dock chính hiển thị vai trò hiện tại */}
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className="flex items-center gap-2.5 px-4 py-2.5 rounded-full bg-gray-900 hover:bg-black text-white shadow-xl hover:shadow-2xl transition-all cursor-pointer border border-white/20 active:scale-95 group"
          title="Bấm để chuyển đổi vai trò (Customer / Staff / Admin)"
        >
          <div className="w-7 h-7 rounded-full overflow-hidden shrink-0 border border-white/40">
            <img
              src={currentUser.avatar}
              alt={currentUser.name}
              className="w-full h-full object-cover"
            />
          </div>

          <div className="flex flex-col text-left">
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] uppercase font-black tracking-wider text-amber-300">
                {currentUser.role}
              </span>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            </div>
            <span className="text-xs font-bold text-gray-200 truncate max-w-[120px] sm:max-w-[150px]">
              {currentUser.name}
            </span>
          </div>

          <div className="text-gray-400 group-hover:text-white transition-colors pl-1">
            {isOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
          </div>
        </button>
      </div>
    </>
  );
}
