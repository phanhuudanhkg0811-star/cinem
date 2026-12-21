import { useState, useEffect } from 'react'
import { OFFERS } from '../../services/mockData'
import { getLandingPromotions } from '../../services/promotionService'

export function OffersGrid({ onCopyCode }) {
  const [offersList, setOffersList] = useState(OFFERS)

  useEffect(() => {
    let isMounted = true
    getLandingPromotions().then((promotions) => {
      if (isMounted && promotions && promotions.length > 0) {
        const mapped = promotions.map((p, idx) => ({
          big: idx === 0,
          when: p.expiresAt
            ? `Áp dụng đến ${new Date(p.expiresAt).toLocaleDateString('vi-VN')}`
            : 'Đang diễn ra',
          title: p.campaignName,
          desc:
            p.description ||
            (p.discountType === 'PERCENTAGE'
              ? `Giảm ${p.discountValue}% cho đơn hàng từ ${p.minOrderAmount ? p.minOrderAmount.toLocaleString('vi-VN') + 'đ' : '0đ'}. Áp dụng khi đặt online.`
              : `Giảm ${p.discountValue?.toLocaleString('vi-VN')}đ trực tiếp trên tổng hóa đơn.`),
          code: p.code,
          img:
            p.bannerUrl ||
            (idx % 2 === 0
              ? 'https://images.unsplash.com/photo-1512389142860-9c449e58a543?auto=format&fit=crop&w=1200&q=80'
              : 'https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?auto=format&fit=crop&w=800&q=80')
        }))
        setOffersList(mapped)
      }
    })

    return () => {
      isMounted = false
    }
  }, [])

  return (
    <section className="block" id="uu-dai" aria-labelledby="ofTitle" style={{ scrollMarginTop: 96 }}>
      <div className="wrap">
        <div className="sec-head">
          <div>
            <h2 className="sec-title" id="ofTitle">
              Ưu đãi
            </h2>
            <p className="sec-sub">
              Nhập mã khi thanh toán vé hoặc combo bắp nước để nhận ưu đãi đặc biệt.
            </p>
          </div>
          <a href="#dat-ve" className="link-more">
            Đặt vé ngay
          </a>
        </div>

        <div className="offers" id="offers">
          {offersList.map((o) => (
            <article
              key={o.code}
              className={`offer ${o.big ? 'big' : ''}`}
              style={{ '--img': `url('${o.img}')` }}
            >
              <div className="offer-when">{o.when}</div>
              <h3>{o.title}</h3>
              <p>{o.desc}</p>
              <div className="offer-code">
                <span>{o.code}</span>
                <button type="button" disabled={!o.code} onClick={() => onCopyCode(o.code)}>
                  Sao chép
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
