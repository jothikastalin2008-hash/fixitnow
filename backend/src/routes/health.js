export const healthPath = '/health';

export function health(_req, res) {
  res.set('Cache-Control', 'no-store');
  res.json({ data: { status: 'ok' } });
}
