import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from "path"

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    proxy: {
      '/api/v1': {
        target: 'http://localhost:8080',
        changeOrigin: true,
        // 如果后端接口不带 /api/v1 前缀，需要取消注释下面的 rewrite
        // rewrite: (path) => path.replace(/^\/api\/v1/, ''),
      },
    },
  },
})