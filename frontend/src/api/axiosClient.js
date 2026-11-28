// src/api/axiosClient.js
import axios from 'axios';
import {
  getStaffToken,
  getCustomerToken,
  clearStaffAuth,
  clearCustomerAuth,
} from '../utils/authStorage';

const baseURL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

function makeClient(getToken, onUnauthorized) {
  const client = axios.create({ baseURL, headers: { 'Content-Type': 'application/json' } });

  client.interceptors.request.use((config) => {
    const token = getToken();
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  });

  client.interceptors.response.use(
    (res) => res,
    (err) => {
      // an expired session sends you back to login; a wrong password on a login screen must not
      const url = err.config?.url ?? '';
      const isAuthCall = url.includes('/login') || url.includes('/signup');
      if (err.response?.status === 401 && !isAuthCall) onUnauthorized();
      return Promise.reject(err);
    }
  );
  return client;
}

export const staffApi = makeClient(getStaffToken, () => {
  clearStaffAuth();
  window.location.assign('/staff/login');
});

export const customerApi = makeClient(getCustomerToken, () => {
  clearCustomerAuth();
  window.location.assign('/login');
});

export default staffApi; // existing components import the default