import { CINEMAS } from '../../services/mockData'

export function Footer() {
  return (
    <footer>
      <div className="wrap">
        <div className="foot-grid">
          <div className="foot-brand">
            <a href="#top" className="logo">
              <span className="logo-mark" aria-hidden="true" />
              Cinem
            </a>
            <p>
              Đặt vé, chọn ghế và mua bắp nước trong một lần. Vé điện tử quét mã QR tại cửa phòng chiếu.
            </p>
            <div className="hotline">1900-CINEM</div>
          </div>

          <div>
            <h4>Khám phá</h4>
            <ul>
              <li><a href="#dang-chieu">Phim đang chiếu</a></li>
              <li><a href="#sap-chieu">Phim sắp chiếu</a></li>
              <li><a href="#uu-dai">Ưu đãi</a></li>
              <li><a href="#thanh-vien">Thành viên</a></li>
            </ul>
          </div>

          <div>
            <h4>Hệ thống rạp</h4>
            <ul id="footCinemas">
              {CINEMAS.map((c) => (
                <li key={c.id}>{c.name}</li>
              ))}
            </ul>
          </div>

          <div>
            <h4>Hỗ trợ</h4>
            <ul>
              <li><a href="#">Chính sách đổi suất và hoàn vé</a></li>
              <li><a href="#">Quy định độ tuổi xem phim</a></li>
              <li><a href="#">Câu hỏi thường gặp</a></li>
              <li><a href="#">Liên hệ</a></li>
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

