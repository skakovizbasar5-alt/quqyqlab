import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    // AI әдіскер сұраулары жергілікті серверге (npm run server) жіберіледі
    proxy: { '/api': 'http://localhost:8787' },
  },
});
