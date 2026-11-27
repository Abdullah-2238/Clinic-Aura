import axios from 'axios';
import { API_BASE_URL } from '../config';

// In-memory token storage to avoid async await overhead on every request
let inMemoryToken = null;
let logoutCallback = null;

export const setAuthToken = (token) => {
  inMemoryToken = token;
};

export const registerLogoutCallback = (cb) => {
  logoutCallback = cb;
};

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000, // 10s timeout rule
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor: attach token from in-memory variable
api.interceptors.request.use(
  (config) => {
    if (inMemoryToken) {
      config.headers.Authorization = `Bearer ${inMemoryToken}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: auto-logout on 401 (excluding /auth/login)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const isLoginEndpoint = error.config && error.config.url && error.config.url.includes('/auth/login');
    if (error.response && error.response.status === 401 && !isLoginEndpoint) {
      if (logoutCallback) {
        logoutCallback();
      }
    }
    return Promise.reject(error);
  }
);

export default api;
