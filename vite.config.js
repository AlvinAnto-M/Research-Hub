import { createLogger, defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
// Keep the IPv4 loopback listener reachable from old links while advertising the Firebase host.
const logger = createLogger();
const logInfo = logger.info.bind(logger);
logger.info = (message, options) => logInfo(
  message.includes('Local:') ? message.replace('127.0.0.1', 'localhost') : message, options
);
export default defineConfig({
  define: { __VERCEL_BUILD__: JSON.stringify(process.env.VERCEL === '1') },
  customLogger: logger,
  plugins: [react()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  server: { proxy: { '/api': 'http://127.0.0.1:3001' } },
  build: { sourcemap: false },
});
