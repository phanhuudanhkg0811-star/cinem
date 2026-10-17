import apiClient from './apiClient';
import mockMovies from '../mock/movies.json';
import mockShowtimes from '../mock/showtimes.json';

const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false';

export const movieService = {
  // Lấy toàn bộ danh sách phim
  async getMovies() {
    if (USE_MOCK) {
      return Promise.resolve([...mockMovies]);
    }
    const response = await apiClient.get('/movies');
    return response.data;
  },

  // Lấy chi tiết 1 bộ phim theo id
  async getMovieById(id) {
    const numId = parseInt(id, 10);
    if (USE_MOCK) {
      const found = mockMovies.find((m) => m.id === numId);
      return Promise.resolve(found || mockMovies[0]);
    }
    const response = await apiClient.get(`/movies/${id}`);
    return response.data;
  },

  // Lấy các suất chiếu của một phim theo ngày
  async getShowtimesByMovie(movieId, date) {
    const numId = parseInt(movieId, 10);
    if (USE_MOCK) {
      const filtered = mockShowtimes.filter((st) => {
        const matchesMovie = st.movieId === numId;
        const matchesDate = !date || st.date === date;
        return matchesMovie && matchesDate;
      });
      return Promise.resolve(filtered);
    }
    const response = await apiClient.get(`/showtimes`, {
      params: { movieId: numId, date },
    });
    return response.data;
  },

  // Lấy chi tiết 1 suất chiếu
  async getShowtimeById(showtimeId) {
    if (USE_MOCK) {
      const found = mockShowtimes.find((st) => st.id === showtimeId);
      return Promise.resolve(found || mockShowtimes[0]);
    }
    const response = await apiClient.get(`/showtimes/${showtimeId}`);
    return response.data;
  },
};

export default movieService;
