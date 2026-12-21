import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation, useNavigate, createMemoryRouter, RouterProvider } from 'react-router-dom'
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

function HistoryControls() {
  const navigate = useNavigate()
  const { search } = useLocation()
  return (
    <>
      <button onClick={() => navigate(-1)}>Back</button>
      <button onClick={() => navigate(1)}>Forward</button>
      <output data-testid="search-url">{search}</output>
    </>
  )
}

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

  it('renders movie list and updates filters when clicking status button and genre chip', async () => {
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

    const comingSoon = screen.getByRole('button', { name: 'Sắp chiếu' })
    expect(comingSoon).toHaveAttribute('aria-pressed', 'false')
    fireEvent.click(comingSoon)
    expect(comingSoon).toHaveAttribute('aria-pressed', 'true')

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

  it('restores the URL query on Back and Forward without reviving a draft', async () => {
    catalogService.searchMovies.mockResolvedValue({ items: sampleMovies, totalItems: 2, page: 1, totalPages: 1 })
    render(
      <MemoryRouter initialEntries={['/movies?q=Dune', '/movies?q=Conan&status=NOW_SHOWING']} initialIndex={1}>
        <HistoryControls />
        <Routes><Route path="/movies" element={<MoviesPage />} /></Routes>
      </MemoryRouter>
    )

    const searchBox = screen.getByRole('searchbox')
    expect(searchBox).toHaveValue('Conan')
    fireEvent.change(searchBox, { target: { value: 'Uncommitted' } })
    fireEvent.click(screen.getByRole('button', { name: 'Back' }))

    expect(searchBox).toHaveValue('Dune')
    expect(screen.getByTestId('search-url')).toHaveTextContent('?q=Dune')
    fireEvent.click(screen.getByRole('button', { name: 'Forward' }))

    expect(searchBox).toHaveValue('Conan')
    expect(screen.getByTestId('search-url')).toHaveTextContent('?q=Conan&status=NOW_SHOWING')
    await act(async () => new Promise((resolve) => setTimeout(resolve, 450)))
    expect(searchBox).toHaveValue('Conan')
    expect(screen.getByTestId('search-url')).toHaveTextContent('?q=Conan&status=NOW_SHOWING')
    expect(catalogService.searchMovies).not.toHaveBeenCalledWith(expect.objectContaining({ query: 'Uncommitted' }))
  })

  it('applies the pending keyword together with a newly selected filter', async () => {
    catalogService.searchMovies.mockResolvedValue({ items: sampleMovies, totalItems: 2, page: 1, totalPages: 1 })
    render(
      <MemoryRouter initialEntries={['/movies?page=3']}>
        <HistoryControls />
        <MoviesPage />
      </MemoryRouter>
    )
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'Dune' } })
    fireEvent.click(screen.getByRole('button', { name: 'Đang chiếu' }))
    await waitFor(() => expect(catalogService.searchMovies).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'NOW_SHOWING', query: 'Dune', page: 1 })
    ))
    expect(screen.getByRole('searchbox')).toHaveValue('Dune')
    expect(screen.getByTestId('search-url')).toHaveTextContent('?status=NOW_SHOWING&q=Dune')
  })

  it('debounces an actual keyword change and replaces the navigation entry', async () => {
    catalogService.searchMovies.mockResolvedValue({ items: sampleMovies, totalItems: 2, page: 1, totalPages: 1 })
    const router = createMemoryRouter([{ path: '/movies', element: <MoviesPage /> }], { initialEntries: ['/movies?page=4'] })
    render(<RouterProvider router={router} />)

    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'Dune' } })
    expect(router.state.location.search).toBe('?page=4')
    await waitFor(() => expect(router.state.location.search).toBe('?q=Dune'))
    expect(router.state.historyAction).toBe('REPLACE')
    await waitFor(() => expect(catalogService.searchMovies).toHaveBeenCalledWith(expect.objectContaining({ query: 'Dune', page: 1 })))
  })

})
