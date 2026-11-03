# 🧰 Utilities & Helper Functions (`src/utils/`)

Chứa các hàm tiện ích dùng chung (Pure Utility Functions) cho toàn bộ Frontend.

---

## 📂 Các file cần tạo:

1. `formatCurrency.js`: Định dạng tiền tệ VNĐ (ví dụ: `85000` ➔ `"85.000 ₫"`):
   ```javascript
   export const formatVND = (amount) =>
     new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
   ```
2. `formatDate.js`: Định dạng ngày giờ suất chiếu (sử dụng `date-fns`):
   * `formatShowtime(isoString)`: `"18:30 - Thứ Sáu, 30/10/2026"`
   * `formatDuration(minutes)`: `"166 phút (2h 46m)"`
3. `pdfExporter.js` (🚀 Phi Hoàng Đức):
   * Chuyển đổi phần tử DOM thẻ vé điện tử thành file PDF tải về máy bằng `html2canvas` + `jspdf`.
4. `cn.js`: Tiện ích kết hợp class Tailwind CSS bằng `clsx` và `tailwind-merge`:
   ```javascript
   import { clsx } from 'clsx';
   import { twMerge } from 'tailwind-merge';
   export function cn(...inputs) { return twMerge(clsx(inputs)); }
   ```
