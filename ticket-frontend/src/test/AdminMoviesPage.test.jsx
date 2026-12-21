import { it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { AdminMoviesPage } from '../pages/admin/AdminMoviesPage'
import { changeMovieStatus, getGenres, manageMovies } from '../services/catalogService'

vi.mock('../services/catalogService', () => ({
  manageMovies: vi.fn(),
  getGenres: vi.fn(),
  changeMovieStatus: vi.fn()
}))

it('clears bulk selection and errors when the admin changes movie pages', async () => {
  getGenres.mockResolvedValue([])
  manageMovies.mockImplementation(async ({ page }) => ({
    items: [{ id: page, title: `Phim ${page}`, status: 'COMING_SOON', durationMinutes: 90 }],
    page,
    totalPages: 2
  }))
  changeMovieStatus.mockRejectedValueOnce(new Error('Không thể áp dụng'))
  render(<AdminMoviesPage />)
  fireEvent.click(await screen.findByLabelText('Chọn Phim 1'))
  fireEvent.click(screen.getByRole('button', { name: 'Đổi trạng thái' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Không thể áp dụng')
  expect(changeMovieStatus).toHaveBeenCalledWith([1], 'NOW_SHOWING')

  fireEvent.click(screen.getByRole('button', { name: 'Trang sau' }))
  expect(await screen.findByLabelText('Chọn Phim 2')).not.toBeChecked()
  expect(screen.queryByRole('region', { name: 'Thao tác hàng loạt' })).not.toBeInTheDocument()
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Trang trước' }))
  expect(await screen.findByLabelText('Chọn Phim 1')).not.toBeChecked()
})
