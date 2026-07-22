import axios from 'axios';

const api = axios.create({ baseURL: '/api' });

const TOKEN_KEY = 'slms.token';

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (t) =>
  t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY);

// Attach the bearer token to every request, read fresh each time so a login or
// logout takes effect immediately without rebuilding the axios instance.
api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

/**
 * Normalise errors so components can rely on `err.message` being something
 * worth showing a person, rather than "Request failed with status code 409".
 */
api.interceptors.response.use(
  (res) => res,
  (error) => {
    if (error.response?.status === 401 && getToken()) {
      setToken(null);
      // Full reload rather than a router push: the auth context is stale and
      // every mounted page is now showing data the user may no longer see.
      window.location.assign('/login?expired=1');
    }

    const message =
      error.response?.data?.message ||
      (error.code === 'ERR_NETWORK'
        ? 'Cannot reach the API. Is the backend running on port 5000?'
        : error.message);

    return Promise.reject(new Error(message));
  }
);

export default api;
