import { useAuth } from '../../context/AuthContext';
import { Link } from 'react-router-dom';
import { ShieldAlert, ArrowLeft, UserCheck } from 'lucide-react';

export default function ProtectedRoute({ children, allowedRoles }) {
  const { currentUser, hasRole, switchPersona } = useAuth();

  if (!hasRole(allowedRoles)) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center p-4 bg-[#fdfdfd]">
        <div className="max-w-md w-full p-8 rounded-2xl bg-white border border-gray-200 shadow-xl text-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center mx-auto shadow-inner">
            <ShieldAlert className="w-8 h-8" />
          </div>

          <div className="space-y-1">
            <span className="text-[10px] font-mono font-bold text-red-600 uppercase tracking-widest bg-red-50 px-2.5 py-0.5 rounded-full border border-red-200">
              TRUY CẬP BỊ TỪ CHỐI • 403 FORBIDDEN
            </span>
            <h2 className="text-xl font-black text-gray-900 uppercase pt-2">
              Khu Vực Giới Hạn Quyền
            </h2>
            <p className="text-xs text-gray-500 leading-relaxed">
              Trang này yêu cầu quyền <strong>{Array.isArray(allowedRoles) ? allowedRoles.join(' hoặc ') : allowedRoles}</strong>.
              Tài khoản hiện tại của bạn là <strong>{currentUser.name}</strong> ({currentUser.role}).
            </p>
          </div>

          {/* Nút hỗ trợ chuyển nhanh quyền để test */}
          <div className="p-3 bg-blue-50/70 border border-blue-200 rounded-xl space-y-2">
            <span className="text-[11px] font-bold text-[#034ea2] block">
              💡 Bạn đang kiểm thử đồ án?
            </span>
            <button
              type="button"
              onClick={() => {
                const targetRole = Array.isArray(allowedRoles) ? allowedRoles[0] : allowedRoles;
                switchPersona(targetRole);
              }}
              className="w-full py-2 px-3 rounded-lg text-xs font-bold bg-[#034ea2] hover:bg-[#023b7a] text-white transition-colors cursor-pointer flex items-center justify-center gap-1.5 shadow-xs"
            >
              <UserCheck className="w-4 h-4" />
              <span>Chuyển Sang Vai Trò {Array.isArray(allowedRoles) ? allowedRoles[0] : allowedRoles} Ngay</span>
            </button>
          </div>

          <div className="pt-2">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-600 hover:text-black transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Quay Lại Trang Chủ Khách Hàng</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return children;
}
