import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Sin proxy: el cliente llama directo al backend usando VITE_API_URL (ver client/.env y src/api/config.js).
// El backend debe permitir CORS con el header Authorization.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    host: true, // accesible desde otros dispositivos de la red local
  },
});
