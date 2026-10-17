import { useState, useEffect, useCallback } from 'react';

/**
 * Custom hook quản lý thời gian giữ ghế tạm thời (Redis Seat-Lock TTL 5 phút).
 * @param {number} initialSeconds - Thời gian giữ ghế (mặc định 300s = 5 phút)
 * @param {function} onTimeout - Callback được gọi khi hết giờ
 */
export function useSeatLockTimer(initialSeconds = 300, onTimeout) {
  const [timeLeft, setTimeLeft] = useState(initialSeconds);
  const [isExpired, setIsExpired] = useState(false);

  useEffect(() => {
    if (timeLeft <= 0) {
      setIsExpired(true);
      if (onTimeout) onTimeout();
      return;
    }

    const timer = setInterval(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [timeLeft, onTimeout]);

  // Đổi sang định dạng mm:ss
  const formatTime = useCallback(() => {
    const m = Math.floor(Math.max(0, timeLeft) / 60);
    const s = Math.max(0, timeLeft) % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  }, [timeLeft]);

  // Đặt lại đồng hồ (khi người dùng bấm chọn lại)
  const resetTimer = useCallback(() => {
    setTimeLeft(initialSeconds);
    setIsExpired(false);
  }, [initialSeconds]);

  // Cảnh báo khẩn cấp khi thời gian còn dưới 60 giây
  const isUrgent = timeLeft > 0 && timeLeft <= 60;

  return {
    timeLeft,
    isExpired,
    isUrgent,
    formatTime: formatTime(),
    resetTimer,
  };
}

export default useSeatLockTimer;
