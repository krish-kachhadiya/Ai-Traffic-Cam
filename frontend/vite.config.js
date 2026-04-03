import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  // Load env file based on mode
  const env = loadEnv(mode, process.cwd(), '')
  
  return {
    plugins: [react()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    server: {
      port: 3000,
      // Only use proxy in development mode
      // In production, frontend directly calls VITE_API_URL
      proxy: mode === 'development' ? {
        '/api': {
          target: env.VITE_API_URL?.replace('/api/v1', '') || 'http://localhost:5001',
          changeOrigin: true,
          secure: false,
        },
      } : undefined,
    },
    build: {
      outDir: 'dist',
      sourcemap: mode === 'development',
      // Optimize for production using esbuild (faster than terser)
      minify: 'esbuild',
    },
  }
})
