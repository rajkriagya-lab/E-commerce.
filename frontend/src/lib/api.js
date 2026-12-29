import axios from 'axios'

const configuredBaseUrl = import.meta.env.VITE_API_URL?.trim();
const apiBaseUrl = (configuredBaseUrl || 'http://localhost:5001/api').replace(/\/$/, '');

const api = axios.create({
  baseURL: apiBaseUrl,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
})

// The API issues an HttpOnly cookie; JavaScript must not read or persist the JWT.

export const getApiError = (error) =>
  error?.response?.data?.message ||
  (error?.code === 'ERR_NETWORK' ? `Cannot reach the API at ${apiBaseUrl}. Check that the backend is running.` : null) ||
  error?.message ||
  'Something went wrong. Please try again.'

export default api
