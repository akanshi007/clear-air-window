import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', 'VITE_');
  const isVercel = Boolean(
    (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env?.VERCEL
  );
  return {
    base: env.VITE_BASE_PATH || (isVercel ? '/' : './'),
    plugins: [react()],
    build: {
      rollupOptions: {
        output: {
          manualChunks: {
            recharts: ['recharts'],
            leaflet: ['leaflet'],
            motion: ['framer-motion'],
            router: ['react-router-dom'],
            icons: ['lucide-react'],
          },
        },
      },
    },
    server: {
      port: 5173,
      proxy: {
        '/api': {
          target: 'http://localhost:3001',
          changeOrigin: true,
        },
      },
    },
  };
});
