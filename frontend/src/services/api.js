import axios from 'axios';

// Resolve backend url from environment or use local default
const API_BASE_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:8000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Configure token injection interceptor
let authTokenGetter = null;

export const setAuthTokenGetter = (getterFn) => {
  authTokenGetter = getterFn;
};

api.interceptors.request.use(
  async (config) => {
    if (authTokenGetter) {
      try {
        const token = await authTokenGetter();
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
      } catch (error) {
        console.error('Failed to retrieve authentication token:', error);
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

export const movieService = {
  getTrending: async (timeWindow = 'week', page = 1) => {
    const response = await api.get(`/movies/trending`, { params: { time_window: timeWindow, page } });
    return response.data;
  },
  getPopular: async (page = 1) => {
    const response = await api.get(`/movies/popular`, { params: { page } });
    return response.data;
  },
  getTopRated: async (page = 1) => {
    const response = await api.get(`/movies/top-rated`, { params: { page } });
    return response.data;
  },
  getUpcoming: async (page = 1) => {
    const response = await api.get(`/movies/upcoming`, { params: { page } });
    return response.data;
  },
  search: async (query, page = 1) => {
    const response = await api.get(`/movies/search`, { params: { query, page } });
    return response.data;
  },
  getDetails: async (tmdbId) => {
    const response = await api.get(`/movies/${tmdbId}`);
    return response.data;
  },
};

export const recommendationService = {
  getHybridRecommendations: async (topN = 12) => {
    const response = await api.get(`/recommendations/hybrid`, { params: { top_n: topN } });
    return response.data;
  },
};

export const userService = {
  syncUser: async (userData) => {
    const response = await api.post(`/auth/sync`, userData);
    return response.data;
  },
  getFavorites: async () => {
    const response = await api.get(`/user/favorites`);
    return response.data;
  },
  addFavorite: async (movieData) => {
    const response = await api.post(`/user/favorites`, movieData);
    return response.data;
  },
  removeFavorite: async (tmdbId) => {
    await api.delete(`/user/favorites/${tmdbId}`);
  },
  getWatchHistory: async () => {
    const response = await api.get(`/user/history`);
    return response.data;
  },
  addToWatchHistory: async (movieData) => {
    const response = await api.post(`/user/history`, movieData);
    return response.data;
  },
  getRatings: async () => {
    const response = await api.get(`/user/ratings`);
    return response.data;
  },
  submitRating: async (tmdbId, rating) => {
    const response = await api.post(`/user/ratings`, { tmdb_id: tmdbId, rating });
    return response.data;
  },
  getPreferences: async () => {
    const response = await api.get(`/user/preferences`);
    return response.data;
  },
  updatePreferences: async (genresList) => {
    const response = await api.put(`/user/preferences`, { favorite_genres: genresList });
    return response.data;
  },
};

export default api;
