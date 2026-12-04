import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  // Default app name, so the UI and page title work without any env file.
  process.env.VITE_APP_NAME = env.VITE_APP_NAME || 'Acme Support';

  return {
    plugins: [react()],
    server: {
      port: 5173,
      // In development the API is proxied, so the browser sees a single origin
      // and the auth cookie works without any CORS setup.
      proxy: {
        '/api': env.DEV_PROXY_TARGET || 'http://localhost:5000',
      },
    },
  };
});
