import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const serverTarget = process.env.VITE_SERVER_TARGET ?? 'http://localhost:3001'
const wsTarget = serverTarget.replace(/^http/, 'ws')

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    fs: {
      allow: ['..'],
    },
    proxy: {
      '/api': {
        target: serverTarget,
        changeOrigin: true,
      },
      '/ws': {
        target: wsTarget,
        ws: true,
      },
    },
  },
})
