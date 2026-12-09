import { defineConfig } from '@playwright/test';

const frontend = 'http://localhost:5178';
const backendPort = '3101';

export default defineConfig({
  testDir: './tests',
  outputDir: './node_modules/.cache/playwright/test-results',
  use: { baseURL: frontend, channel: process.env.PLAYWRIGHT_CHANNEL },
  webServer: [
    {
      command: 'node --env-file=.env.test src/server.js',
      cwd: '../backend',
      env: { PORT: backendPort, APP_ORIGIN: frontend },
      url: `http://127.0.0.1:${backendPort}/health`,
    },
    {
      command: 'npm run dev -- --port 5178',
      env: {
        DEV_API_TARGET: `http://127.0.0.1:${backendPort}`,
        VITE_API_ORIGIN: '',
      },
      url: frontend,
    },
  ],
});
