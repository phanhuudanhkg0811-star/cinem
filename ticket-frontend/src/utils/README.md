# 🧰 Utilities & Helper Functions (`src/utils/`)

Pure helper functions and formatters shared across the frontend application.

---

## 📂 Core Utility Modules:

### 1. `formatCurrency.js`
* Formats integer amounts into standard Vietnamese Dong currency representation (e.g. `85000` ➔ `"85.000 ₫"`):
  ```javascript
  export const formatVND = (amount) =>
    new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount || 0);
  ```

### 2. `formatDate.js`
* Date and time formatting helpers built on `date-fns`:
  * `formatShowtimeDate(date)`: Formats screening dates (e.g. `"Friday, 30/10/2026"`).
  * `formatTime(date)`: Formats start/end hours (e.g. `"18:30"`).
  * `formatDuration(minutes)`: Converts runtime minutes into readable strings (e.g. `"166 min (2h 46m)"`).

### 3. `pdfExporter.js`
* Client-side PDF generator transforming the rendered DOM ticket component into an exportable PDF pass using `html2canvas` and `jspdf`.

### 4. `cn.js`
* Class merging utility combining `clsx` and `tailwind-merge` to resolve conflicting Tailwind utility classes cleanly:
  ```javascript
  import { clsx } from 'clsx';
  import { twMerge } from 'tailwind-merge';

  export function cn(...inputs) {
    return twMerge(clsx(inputs));
  }
  ```
