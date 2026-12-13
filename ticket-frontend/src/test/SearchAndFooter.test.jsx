import { useState } from 'react'
import { describe, it, expect, vi } from 'vitest'
import { render, screen, within, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { SearchModal } from '../components/common/SearchModal'
import { Footer } from '../components/layout/Footer'
import { ScrollToTop } from '../routes/ScrollToTop'
import { searchMovies } from '../services/catalogService'

vi.mock('../services/catalogService', () => ({ searchMovies: vi.fn() }))

function SearchHarness() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button className="search-trigger" onClick={() => setOpen(true)}>Mở tìm kiếm</button>
      <a href="#about">Giới thiệu</a>
      <SearchModal isOpen={open} onClose={() => setOpen(false)} onSelectCinema={() => {}} />
    </>
  )
}

function RouteMarker() {
  const { pathname, search, hash } = useLocation()
  return <output>{pathname}{search}{hash}</output>
}

describe('Qua kiểm thử desktop: bàn phím và chân trang', () => {
  it('keeps focus in search from both tab boundaries and restores the opener on Escape', async () => {
    searchMovies.mockResolvedValue({ items: [{ id: 1, title: 'Dune', status: 'NOW_SHOWING' }] })
    render(<MemoryRouter><SearchHarness /></MemoryRouter>)
    const opener = screen.getByRole('button', { name: 'Mở tìm kiếm' })
    opener.focus()
    fireEvent.click(opener)

    const dialog = screen.getByRole('dialog', { name: 'Tìm kiếm phim' })
    const input = within(dialog).getByRole('textbox', { name: 'Tìm phim hoặc địa điểm rạp' })
    await within(dialog).findByRole('button', { name: /Dune/ })
    expect(input).toHaveFocus()
    const buttons = within(dialog).getAllByRole('button')
    const last = buttons.at(-1)
    fireEvent.keyDown(input, { key: 'Tab', shiftKey: true })
    expect(last).toHaveFocus()
    fireEvent.keyDown(last, { key: 'Tab' })
    expect(input).toHaveFocus()

    screen.getByRole('link', { name: 'Giới thiệu' }).focus()
    expect(input).toHaveFocus()

    fireEvent.keyDown(input, { key: 'Escape' })
    expect(dialog).not.toBeInTheDocument()
    expect(opener).toHaveFocus()
  })

  it('routes footer film filters to the correct catalog and removes empty support links', async () => {
    const scroll = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    const anchor = vi.spyOn(Element.prototype, 'scrollIntoView')
    try {
      render(
        <MemoryRouter initialEntries={['/movies']}>
          <ScrollToTop />
          <RouteMarker />
          <Routes>
            <Route path="/" element={<section id="uu-dai">Ưu đãi thử</section>} />
            <Route path="*" element={<div />} />
          </Routes>
          <Footer />
        </MemoryRouter>
      )
      const footer = screen.getByRole('contentinfo')
      expect(within(footer).getByRole('link', { name: 'Phim đang chiếu' })).toHaveAttribute('href', '/movies?status=NOW_SHOWING')
      expect(within(footer).getByRole('link', { name: 'Phim sắp chiếu' })).toHaveAttribute('href', '/movies?status=COMING_SOON')
      expect(within(footer).getByRole('link', { name: 'Thành viên' })).toHaveAttribute('href', '/member')
      expect(within(footer).getByRole('link', { name: 'Xem địa chỉ rạp' })).toHaveAttribute('href', '#footCinemas')
      expect(within(footer).queryByRole('link', { name: /chính sách đổi suất|câu hỏi thường gặp/i })).not.toBeInTheDocument()
      expect(within(footer).getByText(/Vui lòng hỏi tại quầy rạp/)).toBeInTheDocument()

      fireEvent.click(within(footer).getByRole('link', { name: 'Phim đang chiếu' }))
      expect(screen.getByText('/movies?status=NOW_SHOWING')).toBeInTheDocument()
      expect(scroll).toHaveBeenCalledWith(0, 0)
      fireEvent.click(within(footer).getByRole('link', { name: 'Ưu đãi' }))
      expect(screen.getByText('/#uu-dai')).toBeInTheDocument()
      await waitFor(() => expect(anchor).toHaveBeenCalled())
      expect(anchor.mock.contexts.at(-1)).toHaveAttribute('id', 'uu-dai')
    } finally {
      scroll.mockRestore()
      anchor.mockRestore()
    }
  })
})
