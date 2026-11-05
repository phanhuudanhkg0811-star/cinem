import { useEffect, useState } from 'react'
import { Navbar } from './Navbar'
import { Footer } from './Footer'
import { SearchModal } from '../common/SearchModal'
import { FnbDrawer } from '../common/FnbDrawer'
import '../../styles/catalog.css'

// Shared shell for customer pages other than Home: solid navbar, search modal, F&B drawer, footer.
export function CustomerLayout({ children, onAddOrder }) {
  const [activeModal, setActiveModal] = useState(null) // 'search' | 'fnb' | null

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setActiveModal('search')
      } else if (e.key === 'Escape') {
        setActiveModal(null)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  return (
    <>
      <Navbar solid onOpenSearch={() => setActiveModal('search')} onOpenFnb={() => setActiveModal('fnb')} />
      <main className="page-main">{children}</main>
      <Footer />
      <SearchModal
        isOpen={activeModal === 'search'}
        onClose={() => setActiveModal(null)}
        onSelectCinema={() => setActiveModal(null)}
      />
      <FnbDrawer
        isOpen={activeModal === 'fnb'}
        onClose={() => setActiveModal(null)}
        onAddOrder={(count) => onAddOrder?.(`Đã thêm ${count} món bắp nước vào đơn hàng!`)}
      />
    </>
  )
}
