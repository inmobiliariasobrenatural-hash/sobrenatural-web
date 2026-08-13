import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    open: true,
    historyApiFallback: true,   // sirve index.html para /inmueble/* y /blog/* en dev
  },
  build: {
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        manualChunks(id) {
          // Firebase SDK → chunk separado
          if (id.includes('node_modules/firebase') || id.includes('node_modules/@firebase')) {
            return 'firebase'
          }
          // wasiListings (el archivo más pesado ~1.5 MB) → chunk de datos
          if (id.includes('wasiListings')) {
            return 'data-wasi'
          }
          // Resto de datos estáticos
          if (id.includes('/data/')) {
            return 'data-static'
          }
          // Resto de node_modules → vendor
          if (id.includes('node_modules')) {
            return 'vendor'
          }
        },
      },
    },
  },
})
