import { defineStore } from 'pinia';
import { login as apiLogin, getCurrentUser, logout as apiLogout } from '@/api';

export const useAuthStore = defineStore('auth', {
  state: () => ({
    token: localStorage.getItem('review_token') || '',
    user: JSON.parse(localStorage.getItem('review_user') || 'null'),
  }),
  getters: {
    isLoggedIn: (state) => !!state.token && !!state.user,
    isReviewer: (state) => state.user?.role === 'REVIEWER' || state.user?.role === 'ADMIN',
    isAdmin: (state) => state.user?.role === 'ADMIN',
    isAuthor: (state) => state.user?.role === 'AUTHOR',
    userRole: (state) => state.user?.role || '',
  },
  actions: {
    async login(username, password) {
      const res = await apiLogin(username, password);
      this.token = res.token;
      this.user = res.user;
      localStorage.setItem('review_token', res.token);
      localStorage.setItem('review_user', JSON.stringify(res.user));
      return res;
    },
    async fetchUser() {
      if (!this.token) return null;
      try {
        const res = await getCurrentUser();
        this.user = res.user;
        localStorage.setItem('review_user', JSON.stringify(res.user));
        return res.user;
      } catch {
        this.logout();
        return null;
      }
    },
    async logout() {
      try { await apiLogout(); } catch {}
      this.token = '';
      this.user = null;
      localStorage.removeItem('review_token');
      localStorage.removeItem('review_user');
    },
  },
});
