import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    proxy: {
      '/api': {
        target: process.env.PARSER_URL || 'https://custom-parser.local',
        changeOrigin: true,
        secure: false, // bypass SSL verification
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
})
