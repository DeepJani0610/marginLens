import axios from 'axios';

const TOKEN_KEY = 'marginlens.token';
export const SESSION_ENDED = 'marginlens:session-ended';

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

export const api = axios.create({ baseURL: '/api', timeout: 15000 });

api.interceptors.request.use((config) => {
  const token = tokenStore.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(undefined, (error) => {
  if (error.response?.status === 401 && tokenStore.get()) {
    tokenStore.clear();
    window.dispatchEvent(new Event(SESSION_ENDED));
  }
  return Promise.reject(error);
});

export function readError(error) {
  const details = error.response?.data?.error;
  return {
    message: details?.message ?? 'Cannot reach the MarginLens server. Check that it is running and try again.',
    fields: details?.fields ?? {},
  };
}
