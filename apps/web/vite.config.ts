import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'node:path'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5173,
    open: false,
    // 代理后端 API，所有 /api 请求转发到 FastAPI 服务（契约优先：前后端解耦）
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
      '/temp': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
    },
  },
  build: {
    // 构建优化：分包策略，按功能模块拆分 vendor 依赖
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/react') || id.includes('node_modules/react-dom')) {
            return 'react-vendor'
          }
          if (id.includes('node_modules/react-router')) {
            return 'router-vendor'
          }
          if (id.includes('node_modules/lucide-react')) {
            return 'icon-vendor'
          }
          if (id.includes('node_modules/axios')) {
            return 'http-vendor'
          }
          if (
            id.includes('node_modules/recharts') ||
            id.includes('node_modules/d3') ||
            id.includes('node_modules/victory')
          ) {
            return 'chart-vendor'
          }
          if (id.includes('node_modules/dayjs') || id.includes('node_modules/date-fns')) {
            return 'date-vendor'
          }
        },
      },
    },
    // 生产构建关闭 sourcemap（不暴露源码，遵守宪法 P-07 数据安全）
    chunkSizeWarningLimit: 1000,
    sourcemap: false,
  },
})
