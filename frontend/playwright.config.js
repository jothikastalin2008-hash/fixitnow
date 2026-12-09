import { defineConfig } from '@playwright/test';
import { randomBytes } from 'node:crypto';

const frontend = 'http://localhost:5178';
const backendPort = '3101';
process.env.PLAYWRIGHT_MAIL_KEY ||= randomBytes(32).toString('hex');

export default defineConfig({
  testDir: './tests',
  outputDir: './node_modules/.cache/playwright/test-results',
  use: { baseURL: frontend, channel: process.env.PLAYWRIGHT_CHANNEL },
  webServer: [
    {
      command: 'node --env-file=.env.test tests/fixtures/browser-mail.js',
      cwd: '../backend',
      env: { SMTP_PORT: '3126' },
      url: 'http://127.0.0.1:3127/health',
    },
    {
      command: 'node --env-file=.env.test src/server.js',
      cwd: '../backend',
      env: { PORT: backendPort, APP_ORIGIN: frontend, SMTP_PORT: '3126' },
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
