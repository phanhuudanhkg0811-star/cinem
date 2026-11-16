import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { MoviesPage } from '../pages/customer/MoviesPage'
import * as catalogService from '../services/catalogService'

vi.mock('../components/layout/CustomerLayout', () => ({
  CustomerLayout: ({ children }) => <div data-testid="customer-layout">{children}</div>,
}))

vi.mock('../services/catalogService', () => ({
  searchMovies: vi.fn(),
  getGenres: vi.fn(),
  getRecommendedMovies: vi.fn(),
}))

const sampleMovies = [
  {
    id: 1,
    title: 'Dune: Hành Tinh Cát 2',
    status: 'NOW_SHOWING',
    ageRating: 'T13',
    durationMinutes: 166,
    averageRating: 4.8,
    formats: ['IMAX'],
    genres: [{ id: 1, name: 'Khoa học viễn tưởng' }],
  },
  {
    id: 2,
    title: 'Địa Đạo: Mặt Trời Trong Bóng Tối',
    status: 'NOW_SHOWING',
    ageRating: 'T16',
    durationMinutes: 128,
    averageRating: 4.6,
    formats: ['2D'],
    genres: [{ id: 2, name: 'Lịch sử' }],
  },
]

describe('UC02 - MoviesPage Catalog & Filtering UI', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    catalogService.getGenres.mockResolvedValue([
      { id: 1, name: 'Khoa học viễn tưởng' },
      { id: 2, name: 'Lịch sử' },
    ])
    catalogService.getRecommendedMovies.mockResolvedValue([])
  })

  it('renders movie list and updates filters when clicking status tab and genre chip', async () => {
    catalogService.searchMovies.mockResolvedValue({
      items: sampleMovies,
      totalItems: 2,
      page: 1,
      totalPages: 1,
    })

    render(
      <MemoryRouter initialEntries={['/movies']}>
        <Routes>
          <Route path="/movies" element={<MoviesPage />} />
        </Routes>
      </MemoryRouter>
    )

    expect(await screen.findByText('2 phim')).toBeInTheDocument()
    expect(screen.getByText('Dune: Hành Tinh Cát 2')).toBeInTheDocument()
    expect(screen.getByText('Địa Đạo: Mặt Trời Trong Bóng Tối')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('tab', { name: 'Sắp chiếu' }))

    await waitFor(() => {
      expect(catalogService.searchMovies).toHaveBeenCalledWith(
        expect.objectContaining({ status: 'COMING_SOON' })
      )
    })

    fireEvent.click(screen.getByRole('button', { name: 'Khoa học viễn tưởng' }))

    await waitFor(() => {
      expect(catalogService.searchMovies).toHaveBeenCalledWith(
        expect.objectContaining({ status: 'COMING_SOON', genreId: '1' })
      )
    })
  })

  it('renders empty state notice and recommended fallback movies when no results match', async () => {
    catalogService.searchMovies.mockResolvedValue({
      items: [],
      totalItems: 0,
      page: 1,
      totalPages: 0,
    })
    catalogService.getRecommendedMovies.mockResolvedValue([sampleMovies[0]])

    render(
      <MemoryRouter initialEntries={['/movies?q=NonExistent']}>
        <Routes>
          <Route path="/movies" element={<MoviesPage />} />
        </Routes>
      </MemoryRouter>
    )

    expect(
      await screen.findByText(
        'Không tìm thấy phim phù hợp. Mời bạn xem các phim đang chiếu nổi bật bên dưới.'
      )
    ).toBeInTheDocument()
    expect(await screen.findByText('Dune: Hành Tinh Cát 2')).toBeInTheDocument()
  })
})
