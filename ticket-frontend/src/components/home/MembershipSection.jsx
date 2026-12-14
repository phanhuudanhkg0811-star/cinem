import { Link } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'

export function MembershipSection() {
  const { user } = useAuth()
  const tier = (user?.membershipTier || 'SILVER').toUpperCase()
  const points = user?.currentPoints ?? 0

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

          {user ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: 12,
                  padding: '14px 18px',
                  borderRadius: 14,
                  background: 'var(--surface)',
                  border: '1px solid var(--line)'
                }}
              >
                <div>
                  <div style={{ fontSize: 12, color: 'var(--muted)' }}>Hội viên đang đăng nhập</div>
                  <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text)', marginTop: 2 }}>
                    {user.fullName || user.email}
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <span
                    style={{
                      display: 'inline-block',
                      padding: '3px 10px',
                      borderRadius: 999,
                      fontSize: 11,
                      fontWeight: 800,
                      letterSpacing: '0.05em',
                      background: 'color-mix(in srgb, var(--gold) 15%, transparent)',
                      color: 'var(--gold)',
                      border: '1px solid color-mix(in srgb, var(--gold) 40%, transparent)'
                    }}
                  >
                    {tier} &bull; {points.toLocaleString('vi-VN')} PTS
                  </span>
                </div>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                <Link to="/member" className="btn btn-gold" style={{ minHeight: 48, padding: '0 22px' }}>
                  Xem thẻ &amp; Đổi ưu đãi
                </Link>
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                <Link to="/auth/register" className="btn btn-gold" style={{ minHeight: 48, padding: '0 24px' }}>
                  Đăng ký thành viên (+100 Điểm)
                </Link>
                <Link to="/auth/login" className="btn btn-ghost" style={{ minHeight: 48, padding: '0 20px' }}>
                  Đăng nhập
                </Link>
              </div>
              <p className="form-note" style={{ margin: 0 }}>
                Miễn phí đăng ký. Tích điểm ngay từ đơn đầu tiên và áp dụng kho mã ưu đãi độc quyền.
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
