import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { '@': path.resolve(__dirname, './src') },
  },
  server: { port: 5173, host: true },
  build: {
    target: 'esnext',
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor':  ['react', 'react-dom', 'react-router'],
          'mui-core':      ['@mui/material', '@mui/icons-material', '@emotion/react', '@emotion/styled'],
          'mui-datagrid':  ['@mui/x-data-grid'],
          'query':         ['@tanstack/react-query'],
          'charts':        ['recharts'],
          'motion':        ['framer-motion'],
          'forms':         ['react-hook-form', 'zod', '@hookform/resolvers'],
          'utils':         ['axios', 'date-fns', 'zustand', 'qrcode', 'jwt-decode'],
        },
      },
    },
  },
})
