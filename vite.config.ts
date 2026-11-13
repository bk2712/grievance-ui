import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

/**
 * Portal-aware Vite config.
 *
 *   npm run dev              → VITE_PORTAL=citizen, port 5173, output dist/citizen/
 *   npm run dev:staff        → VITE_PORTAL=staff,   port 5174, output dist/staff/
 *
 * Both share the same source tree and the same backend; src/app/router.tsx picks
 * citizen-only vs staff-only route tree based on VITE_PORTAL at load time.
 */
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const portal = (env.VITE_PORTAL || 'citizen') as 'citizen' | 'staff';
  const port = portal === 'staff' ? 5174 : 5173;
  const backend = env.VITE_API_BASE_URL || 'http://localhost:8080';
  const wsBackend = backend.replace(/^http/, 'ws');

  return {
    plugins: [react()],
    // WHY: sockjs-client references Node's `global` which doesn't exist in the browser.
    define: {
      global: 'window',
      // Make the portal name available at compile time for conditional imports / titles.
      __PORTAL__: JSON.stringify(portal),
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    server: {
      port,
      strictPort: true,       // fail loudly if the port is taken rather than silently drifting
      proxy: {
        '/api': { target: backend, changeOrigin: true },
        '/ws': { target: wsBackend, ws: true, changeOrigin: true },
      },
    },
    preview: { port, strictPort: true },
    build: {
      sourcemap: true,
      outDir: `dist/${portal}`,
    },
  };
});
