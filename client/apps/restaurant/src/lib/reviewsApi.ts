import axios from 'axios';

/** Reviews live at /api/v1/reviews (not under restaurant/public). */
const reviewsApi = axios.create({
  baseURL: import.meta.env.VITE_API_URL
    ? `${import.meta.env.VITE_API_URL}/api/v1/reviews`
    : '/api/v1/reviews',
  headers: {
    'Content-Type': 'application/json',
  },
});

export default reviewsApi;
