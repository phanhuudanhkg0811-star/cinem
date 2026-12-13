import { Link } from 'react-router-dom'
import { CINEMAS } from '../../services/mockData'

// Scroll even when a catalog link only changes filters on the current pathname.
function scrollOnPrimaryNavigation(event) {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey ||
      event.ctrlKey || event.shiftKey || event.altKey) return
  window.scrollTo(0, 0)
}

export function Footer() {
  const currentCinema = CINEMAS[0]

  return (
    <footer>
      <div className="wrap">
        <div className="foot-grid">
          <div className="foot-brand">
            <Link to="/" className="logo" onClick={scrollOnPrimaryNavigation}>
              <span className="logo-mark" aria-hidden="true" />
              Cinem
            </Link>
            <p>
              Đặt vé, chọn ghế và mua bắp nước trong một lần. Vé điện tử quét mã QR tại cửa phòng chiếu.
            </p>
            <div className="hotline">1900-CINEM</div>
          </div>

          <div>
            <h4>Khám phá</h4>
            <ul>
              <li><Link to="/movies?status=NOW_SHOWING" onClick={scrollOnPrimaryNavigation}>Phim đang chiếu</Link></li>
              <li><Link to="/movies?status=COMING_SOON" onClick={scrollOnPrimaryNavigation}>Phim sắp chiếu</Link></li>
              <li><Link to="/#uu-dai">Ưu đãi</Link></li>
              <li><Link to="/member" onClick={scrollOnPrimaryNavigation}>Thành viên</Link></li>
            </ul>
          </div>

          <div>
            <h4>Địa điểm rạp</h4>
            <ul id="footCinemas">
              <li style={{ color: 'var(--text)', fontWeight: 600 }}>{currentCinema.name}</li>
              <li>{currentCinema.addr}</li>
              <li>Hotline: {currentCinema.phone || '1900-CINEM'}</li>
              <li>Mở cửa: {currentCinema.hours || '08:00 – 24:00 (Hàng ngày)'}</li>
              <li>Phòng chiếu: 2D, 3D, IMAX Laser, VIP</li>
            </ul>
          </div>

          <div>
            <h4>Hỗ trợ</h4>
            <ul>
              <li>Vui lòng hỏi tại quầy rạp về việc đổi suất, hoàn vé và giới hạn độ tuổi.</li>
              <li><a href="#footCinemas">Xem địa chỉ rạp</a></li>
            </ul>
          </div>
        </div>

        <div className="big-word" aria-hidden="true">Cinem</div>

        <div className="foot-bottom">
          <span>&copy; 2026 Cinem. Đồ án Nhập môn Công nghệ Phần mềm &mdash; Nhóm 01.</span>
          <span>Facebook &bull; TikTok &bull; YouTube</span>
        </div>
      </div>
    </footer>
  )
}
