import axios from 'axios';

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1',
});

api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('skillflex_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    const guestPass = localStorage.getItem('eduloop_guest_pass');
    if (guestPass) {
      config.headers['x-guest-pass'] = guestPass;
    }
  }
  return config;
});

export default api;
