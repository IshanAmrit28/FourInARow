import axiosBase from 'axios';

// Create axios instance with base URL from environment
// When using Vite proxy, leave baseURL empty or use '/' for relative paths
const axios = axiosBase.create({
  baseURL: import.meta.env.VITE_API_URL || '/',
  withCredentials: false
});

// Set up axios interceptor to automatically add token to requests
axios.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Set up response interceptor to handle token expiration
axios.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token expired or invalid
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/';
    }
    return Promise.reject(error);
  }
);

export default axios;
