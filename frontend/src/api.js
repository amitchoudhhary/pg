import axios from 'axios'

const api = axios.create({ baseURL: (import.meta.env.VITE_API_URL || '') + '/api' })

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('nk_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (r) => r,
  (err) => {
    if (err.response?.status === 401 && localStorage.getItem('nk_token')) {
      localStorage.removeItem('nk_token')
      window.location.href = '/login'
    }
    return Promise.reject(err)
  },
)

export const errMsg = (err) => err.response?.data?.message || err.message || 'Something went wrong'
export const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '-'
export const inr = (n) => '₹' + Number(n || 0).toLocaleString('en-IN')

export default api
