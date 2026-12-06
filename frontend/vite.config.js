import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// The proxy forwards /api calls to the Express backend (PORT in backend/.env)
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': 'http://localhost:3000',
    },
  },
})
