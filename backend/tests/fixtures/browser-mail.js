import { createServer } from 'node:http';
import { startMailCapture } from './mail-capture.js';

if (process.env.NODE_ENV !== 'test' || !process.env.PLAYWRIGHT_MAIL_KEY)
  throw new Error('Browser mail capture requires the test environment');

const capture = await startMailCapture(Number(process.env.SMTP_PORT));
const server = createServer((req, res) => {
  if (req.url === '/health') return res.writeHead(204).end();
  if (req.headers.authorization !== `Bearer ${process.env.PLAYWRIGHT_MAIL_KEY}`)
    return res.writeHead(403).end();
  const { searchParams } = new URL(req.url, 'http://localhost');
  const link = capture.take(searchParams.get('address'));
  res.writeHead(link ? 200 : 404, {
    'Content-Type': 'application/json',
    'Cache-Control': 'no-store',
  });
  res.end(JSON.stringify({ link }));
});
server.listen(3127, '127.0.0.1');
