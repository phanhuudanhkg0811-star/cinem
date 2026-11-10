import { useState } from 'react'
import { Link } from 'react-router-dom'

export function MembershipSection({ onRegisterSuccess }) {
  const [formData, setFormData] = useState({ name: '', phone: '', email: '' })
  const [note, setNote] = useState('Miễn phí. Nhận ngay 100 điểm chào mừng.')
  const [isError, setIsError] = useState(false)

  const handleSubmit = (e) => {
    e.preventDefault()
    const { name, phone, email } = formData

    if (!name.trim() || !/^0\d{9}$/.test(phone.trim()) || !/^\S+@\S+\.\S+$/.test(email.trim())) {
      setIsError(true)
      setNote('Kiểm tra lại: cần họ tên, số điện thoại 10 số bắt đầu bằng 0 và email hợp lệ.')
      return
    }

    setIsError(false)
    setNote('Đăng ký thành công! 100 điểm chào mừng đã vào tài khoản của bạn.')
    setFormData({ name: '', phone: '', email: '' })
    onRegisterSuccess()
  }

  return (
    <section className="block" id="thanh-vien" aria-labelledby="mbTitle">
      <div className="wrap member">
        <div className="cards-stack" aria-hidden="true">
          {/* Silver */}
          <div className="mcard m-silver">
            <div className="row">
              <span className="logo">
                <span className="logo-mark" />
                Cinem
              </span>
            </div>
            <div>
              <div className="tier">Silver</div>
              <div className="perk">Tích 5% mỗi giao dịch</div>
            </div>
          </div>

          {/* Gold */}
          <div className="mcard m-gold">
            <div className="row">
              <span className="logo">
                <span className="logo-mark" />
                Cinem
              </span>
            </div>
            <div>
              <div className="tier">Gold</div>
              <div className="perk">Tích 7% &bull; Bắp miễn phí tháng sinh nhật</div>
            </div>
          </div>

          {/* Platinum */}
          <div className="mcard m-plat">
            <div className="row">
              <span className="logo">
                <span className="logo-mark" />
                Cinem
              </span>
            </div>
            <div className="row">
              <div>
                <div className="tier">Platinum</div>
                <div className="perk">Tích 10% &bull; Miễn phụ thu IMAX</div>
              </div>
            </div>
          </div>
        </div>

        <div>
          <h2 className="sec-title" id="mbTitle">
            Thành viên Cinem
          </h2>
          <p className="sec-sub">
            Mỗi giao dịch đều được tích điểm, 1 điểm bằng 1.000đ. Dùng điểm đổi bắp nước hoặc trừ thẳng vào giá vé.
          </p>

          <ul className="tiers">
            <li>
              <strong>Silver</strong>
              <span>Ngay khi đăng ký (+100 PTS)</span>
            </li>
            <li>
              <strong>Gold</strong>
              <span>Chi tiêu từ 2.000.000đ trong năm</span>
            </li>
            <li>
              <strong>Platinum</strong>
              <span>Chi tiêu từ 5.000.000đ trong năm</span>
            </li>
          </ul>

          <form className="form" id="signupForm" onSubmit={handleSubmit} noValidate>
            <label className="sr" htmlFor="suName">
              Họ và tên
            </label>
            <input
              id="suName"
              name="name"
              placeholder="Họ và tên"
              autoComplete="name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
            />

            <label className="sr" htmlFor="suPhone">
              Số điện thoại
            </label>
            <input
              id="suPhone"
              name="phone"
              placeholder="Số điện thoại (10 số)"
              autoComplete="tel"
              inputMode="tel"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              required
            />

            <label className="sr" htmlFor="suEmail">
              Email
            </label>
            <input
              id="suEmail"
              className="full"
              name="email"
              type="email"
              placeholder="Email"
              autoComplete="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              required
            />

            <button className="btn btn-gold full" type="submit">
              Đăng ký nhanh (+100 Điểm)
            </button>

            <p
              className="form-note"
              id="suNote"
              style={{ color: isError ? 'var(--crimson)' : undefined }}
            >
              {note}{' '}
              <Link to="/auth/register" style={{ color: 'var(--gold)', fontWeight: 600 }}>
                Điền hồ sơ hội viên đầy đủ &rarr;
              </Link>
            </p>
          </form>
        </div>
      </div>
    </section>
  )
}
