import { Link } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'

export function MembershipSection() {
  const { user } = useAuth()
  const tier = (user?.loyalty?.tier ?? user?.membershipTier ?? 'SILVER').toUpperCase()
  const points = user?.loyalty?.points ?? user?.currentPoints ?? 0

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
              <div className="perk">Tích 5% số tiền thực trả</div>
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
              <div className="perk">Tích 5% &bull; Từ 150 điểm</div>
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
                <div className="perk">Tích 5% &bull; Từ 500 điểm</div>
              </div>
            </div>
          </div>
        </div>

        <div>
          <h2 className="sec-title" id="mbTitle">
            Thành viên Cinem
          </h2>
          <p className="sec-sub">
            Mọi hạng thành viên đều tích điểm từ 5% số tiền thực trả. Cứ 1.000đ trong phần này được 1 điểm,
            làm tròn đến điểm gần nhất. Dùng điểm để đổi voucher ưu đãi.
          </p>

          <ul className="tiers">
            <li>
              <strong>Silver</strong>
              <span>Ngay khi đăng ký</span>
            </li>
            <li>
              <strong>Gold</strong>
              <span>Từ 150 điểm</span>
            </li>
            <li>
              <strong>Platinum</strong>
              <span>Từ 500 điểm</span>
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
                  Đăng ký thành viên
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
