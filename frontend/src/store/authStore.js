import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { api } from '../lib/api';

export const useAuthStore = create(
  persist(
    (set, get) => ({
      accessToken: null,
      refreshToken: null,
      user: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,

      setTokens: (access, refresh) => {
        set({ accessToken: access, refreshToken: refresh, isAuthenticated: true });
      },

      login: async (username, password) => {
        set({ isLoading: true, error: null });
        try {
          const response = await api.post('/login/', { username, password });
          const { access, refresh } = response.data;
          set({ accessToken: access, refreshToken: refresh, isAuthenticated: true, isLoading: false });
          get().fetchUserProfile();
        } catch (error) {
          console.error("Login failed:", error.response?.data || error.message);
          let displayError = "Login failed. Please try again.";
          if (error.response?.data?.detail === "No active account found with the given credentials") {
            displayError = "Username or password is incorrect. Please try again.";
          } else if (typeof error.response?.data === 'string') {
            displayError = error.response.data;
          } else if (error.response?.data?.detail) {
            displayError = error.response.data.detail;
          }
          set({ error: displayError, isLoading: false, isAuthenticated: false });
          throw error;
        }
      },

      // Sign in (or sign up) via Google ID token
      googleLogin: async (credential) => {
        set({ isLoading: true, error: null });
        try {
          const response = await api.post('/auth/google/', { credential });
          const { access, refresh, user } = response.data;
          set({
            accessToken: access,
            refreshToken: refresh,
            user,
            isAuthenticated: true,
            isLoading: false,
          });
          return user;
        } catch (error) {
          console.error('Google login failed:', error.response?.data || error.message);
          const displayError =
            error.response?.data?.error ||
            error.response?.data?.detail ||
            'Google sign-in failed. Please try again.';
          set({ error: displayError, isLoading: false, isAuthenticated: false });
          throw error;
        }
      },

      register: async (userData) => {
        set({ isLoading: true, error: null });
        try {
          await api.post('/register/', userData);
          set({ isLoading: false });
        } catch (axiosError) {
          console.error('Registration failed:', axiosError.response?.data || axiosError.message);
          let displayError = "Registration failed. Please try again.";
          const backendError = axiosError.response?.data;
          if (backendError && typeof backendError === 'object') {
            if (typeof backendError.detail === 'string') {
              displayError = backendError.detail;
            } else {
              const fieldErrorKeys = Object.keys(backendError);
              if (fieldErrorKeys.length > 0) {
                const firstFieldName = fieldErrorKeys[0];
                const firstFieldMessages = backendError[firstFieldName];
                if (Array.isArray(firstFieldMessages) && firstFieldMessages.length > 0) {
                  displayError = firstFieldMessages[0];
                } else {
                  displayError = JSON.stringify(backendError);
                }
              } else {
                displayError = JSON.stringify(backendError);
              }
            }
          } else if (typeof backendError === 'string') {
            displayError = backendError;
          }
          set({ error: displayError, isLoading: false });
          throw axiosError;
        }
      },

      logout: () => {
        set({ accessToken: null, refreshToken: null, user: null, isAuthenticated: false, error: null });
      },

      fetchUserProfile: async () => {
        const { isAuthenticated } = get();
        if (!isAuthenticated) return;

        set({ isLoading: true, error: null });
        try {
          const response = await api.get('/profile/');
          set({ user: response.data, isLoading: false });
        } catch (error) {
          console.error('Failed to fetch user profile:', error.response?.data || error.message);
          if (error.response?.status !== 401) {
            set({ error: 'Failed to fetch profile', isLoading: false });
          } else {
            set({ isLoading: false });
          }
        }
      },

    }),
    {
      name: 'auth-storage',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        isAuthenticated: state.isAuthenticated,
        user: state.user,
      }),
    }
  )
);