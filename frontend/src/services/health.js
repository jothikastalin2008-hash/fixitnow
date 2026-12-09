import { api } from './api.js';

export async function getHealth(signal) {
  const { data } = await api.get('/health', { signal });
  if (data?.data?.status !== 'ok')
    throw new Error('Unexpected health response');
  return data.data;
}
