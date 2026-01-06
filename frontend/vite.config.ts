import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0', // 監聽所有網路介面，讓其他設備可以連接
    port: 5173,
    allowedHosts: [
      '.ngrok-free.app',
      '.ngrok-free.dev',
      '.ngrok.io',
      'localhost',
    ],
    proxy: {
      // 將 API 請求代理到後端
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
      // 將 WebSocket 請求代理到後端
      '/ws': {
        target: 'ws://localhost:8000',
        ws: true,
      },
      // 將健康檢查請求代理到後端
      '/health': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
    },
  },
})
