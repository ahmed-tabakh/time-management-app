import axios from 'axios';
import { useAuthStore } from '../store/authStore';

// Use Vite env var or default to same-origin /api (works in production via Django WhiteNoise)
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
  withCredentials: false, // JWT in Authorization header, not cookies
});

// Request interceptor: attach access token
api.interceptors.request.use(
  (config) => {
    const { accessToken } = useAuthStore.getState();
    if (accessToken) {
      config.headers.Authorization = `Bearer ${accessToken}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: auto-refresh on 401
let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach(({ resolve, reject }) => {
    if (error) reject(error);
    else resolve(token);
  });
  failedQueue = [];
};

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // Only handle 401 on non-refresh requests
    if (error.response?.status === 401 && !originalRequest._retry) {
      // Skip refresh for the refresh endpoint itself to avoid loops
      if (originalRequest.url?.includes('/token/refresh/')) {
        useAuthStore.getState().logout();
        return Promise.reject(error);
      }

      // Never try to refresh as part of a failed sign-in request
      if (
        originalRequest.url?.includes('/login/') ||
        originalRequest.url?.includes('/register/') ||
        originalRequest.url?.includes('/auth/google/')
      ) {
        return Promise.reject(error);
      }

      if (isRefreshing) {
        // Queue this request until refresh completes
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            if (originalRequest.headers) {
              originalRequest.headers.Authorization = `Bearer ${token}`;
            }
            return api(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const { refreshToken } = useAuthStore.getState();
        if (!refreshToken) throw new Error('No refresh token');

        const response = await axios.post(
          `${API_BASE_URL}/token/refresh/`,
          { refresh: refreshToken },
          { headers: { 'Content-Type': 'application/json' } }
        );

        const { access, refresh } = response.data;
        useAuthStore.getState().setTokens(access, refresh);
        processQueue(null, access);

        if (originalRequest.headers) {
          originalRequest.headers.Authorization = `Bearer ${access}`;
        }
        return api(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError, null);
        useAuthStore.getState().logout();
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

// Helper to normalize error shape for components using the old fetch-based api
export const toApiError = (error) => {
  if (axios.isAxiosError(error)) {
    return {
      status: error.response?.status,
      details: error.response?.data,
      message: error.response?.data?.detail || error.message,
    };
  }
  return { message: String(error) };
};
