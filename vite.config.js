import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { existsSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';

export default defineConfig({
  base: '/',
  publicDir: false,
  build: {
    outDir: 'public',
    emptyOutDir: false,
    sourcemap: false,
    cssCodeSplit: true,
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/react/') || id.includes('node_modules/react-dom/')) {
            return 'react-vendor';
          }
          if (id.includes('node_modules/lucide-react/')) {
            return 'lucide-icons';
          }
          if (id.includes('node_modules/xlsx/')) {
            return 'xlsx';
          }
        }
      }
    }
  },
  plugins: [
    react(),
    {
      name: 'clean-public-assets',
      apply: 'build',
      buildStart() {
        const assetsDir = resolve('public/assets');
        if (existsSync(assetsDir)) {
          rmSync(assetsDir, { recursive: true, force: true });
        }
      }
    }
  ],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true
      }
    }
  }
});
