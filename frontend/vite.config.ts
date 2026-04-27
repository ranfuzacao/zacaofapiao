import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function getBackendPort(): number {
  const configPath = path.resolve(__dirname, '../backend/config/config.json');

  try {
    const config = JSON.parse(fs.readFileSync(configPath, 'utf-8')) as { port?: number };
    if (typeof config.port === 'number' && Number.isInteger(config.port)) {
      return config.port;
    }
  } catch (_error) {
    // 使用默认端口
  }

  return 8765;
}

const backendPort = getBackendPort();

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [vue()],
  server: {
    port: 8766,
    host: '0.0.0.0', // 监听所有网络接口，支持局域网访问
    proxy: {
      '/api': {
        target: `http://localhost:${backendPort}`,
        changeOrigin: true,
      },
    },
  },
});
