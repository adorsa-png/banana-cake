import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// No proxy: the SPA calls the API cross-origin and the API's CORS allow-list authorises :5173.
export default defineConfig({
  plugins: [react()],
  server: { port: 5173 },
  test: { environment: 'node' },
});
