import axios from 'axios';

// The auth token is an httpOnly cookie set by the server. This code never sees or
// stores it; withCredentials just tells the browser to send it along.
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  withCredentials: true,
  timeout: 90000, // generous: free hosting tiers can take a while to wake up
});

let onUnauthorized = () => {};
export function setUnauthorizedHandler(handler) {
  onUnauthorized = handler;
}

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = error.config?.url || '';
    // A 401 from login/signup means bad credentials, not an expired session.
    const isCredentialCheck = url === '/auth/login' || url === '/auth/signup';
    if (error.response?.status === 401 && !isCredentialCheck) onUnauthorized();
    return Promise.reject(error);
  }
);

export function errorMessage(error) {
  if (error.response?.data?.error) return error.response.data.error;
  if (error.code === 'ECONNABORTED') return 'The request timed out. Please try again.';
  return 'Cannot reach the server. Please try again.';
}
