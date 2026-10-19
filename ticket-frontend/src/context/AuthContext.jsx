import { createContext, useContext, useState, useEffect } from 'react';

// Định nghĩa 4 Personas chuẩn nghiệp vụ rạp chiếu phim CINEM (Theo SDP)
export const PERSONAS = {
  CUSTOMER: {
    id: 1,
    role: 'CUSTOMER',
    name: 'Nguyễn Văn A',
    email: 'khachhang@cinem.vn',
    avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?q=80&w=200&auto=format&fit=crop',
    title: 'Khán Giả / Thành Viên',
    tag: 'CINEM Star Gold',
    badgeColor: 'bg-orange-100 text-[#f26b38] border-orange-200',
    meta: {
      points: 1250,
      tier: 'Gold Member',
      spentTotal: 2450000,
    },
  },
  STAFF_POS: {
    id: 2,
    role: 'STAFF_POS',
    name: 'Lê Thị B',
    email: 'pos.quay@cinem.vn',
    avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?q=80&w=200&auto=format&fit=crop',
    title: 'Nhân Viên Bán Vé & Bắp Nước',
    tag: 'Quầy Box Office #02',
    badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    meta: {
      station: 'Quầy Vé & Bắp Nước Sảnh Chính',
      shift: 'Ca Sáng (08:00 - 16:00)',
      cashRegisterBalance: 3500000,
    },
  },
  STAFF_CHECKIN: {
    id: 3,
    role: 'STAFF_CHECKIN',
    name: 'Trần Văn C',
    email: 'soatve.hall01@cinem.vn',
    avatar: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?q=80&w=200&auto=format&fit=crop',
    title: 'Nhân Viên Soát Vé Cửa Rạp',
    tag: 'Cửa Rạp 01 • IMAX Laser',
    badgeColor: 'bg-blue-100 text-[#034ea2] border-blue-200',
    meta: {
      station: 'Cửa Phòng Chiếu IMAX Laser 01',
      shift: 'Ca Chiều (14:00 - 22:00)',
      scannedToday: 142,
    },
  },
  ADMIN: {
    id: 4,
    role: 'ADMIN',
    name: 'Phan Hữu Danh',
    email: 'admin@cinem.vn',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=200&auto=format&fit=crop',
    title: 'Giám Đốc Vận Hành Cụm Rạp',
    tag: 'Cinema Operations Director',
    badgeColor: 'bg-purple-100 text-purple-800 border-purple-200',
    meta: {
      department: 'Ban Quản Lý CINEM TP.HCM',
      accessLevel: 'Full System Access',
      cinemasManaged: 3,
    },
  },
};

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  // Lấy persona lưu từ localStorage hoặc mặc định là CUSTOMER
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const saved = localStorage.getItem('cinem_auth_persona');
      if (saved && PERSONAS[saved]) {
        return PERSONAS[saved];
      }
    } catch (e) {
      console.warn('Lỗi đọc auth persona từ storage', e);
    }
    return PERSONAS.CUSTOMER;
  });

  // Chuyển đổi vai trò tức thì (1-Click Persona Switch)
  const switchPersona = (roleKey) => {
    const persona = PERSONAS[roleKey];
    if (persona) {
      setCurrentUser(persona);
      try {
        localStorage.setItem('cinem_auth_persona', roleKey);
      } catch (e) {
        console.warn('Lỗi lưu auth persona vào storage', e);
      }
    }
  };

  // Giả lập Đăng nhập thông thường
  const login = (roleKey = 'CUSTOMER') => {
    switchPersona(roleKey);
    return true;
  };

  // Giả lập Đăng xuất (chuyển về Customer)
  const logout = () => {
    switchPersona('CUSTOMER');
  };

  // Helper kiểm tra quyền
  const hasRole = (roles) => {
    if (!roles || roles.length === 0) return true;
    if (typeof roles === 'string') return currentUser.role === roles;
    return roles.includes(currentUser.role);
  };

  const isCustomer = currentUser.role === 'CUSTOMER';
  const isStaff = currentUser.role === 'STAFF_POS' || currentUser.role === 'STAFF_CHECKIN';
  const isAdmin = currentUser.role === 'ADMIN';

  const value = {
    currentUser,
    switchPersona,
    login,
    logout,
    hasRole,
    isCustomer,
    isStaff,
    isAdmin,
    personas: PERSONAS,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
