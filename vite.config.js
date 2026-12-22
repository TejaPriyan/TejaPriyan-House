import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base './' makes the build work on Vercel, Netlify and GitHub Pages
export default defineConfig({
  plugins: [react()],
  base: './',
  build: {
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/three')) return 'vendor-three'
          if (id.includes('node_modules/react-dom') || id.includes('node_modules/react/')) return 'vendor-react'
          if (id.includes('node_modules/@react-three/')) return 'vendor-r3f'
        },
      },
    },
  },
})
