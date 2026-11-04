import { OFFERS } from '../../services/mockData'

export function OffersGrid({ onCopyCode }) {
  return (
    <section className="block" id="uu-dai" aria-labelledby="ofTitle">
      <div className="wrap">
        <div className="sec-head">
          <div>
            <h2 className="sec-title" id="ofTitle">
              Ưu đãi
            </h2>
            <p className="sec-sub">
              Nhập mã khi thanh toán. Mỗi mã dùng được một lần cho mỗi tài khoản.
            </p>
          </div>
          <a href="#" className="link-more">
            Tất cả ưu đãi
          </a>
        </div>

        <div className="offers" id="offers">
          {OFFERS.map((o) => (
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
                <button type="button" onClick={() => onCopyCode(o.code)}>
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

