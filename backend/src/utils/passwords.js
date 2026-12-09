import { randomBytes } from 'node:crypto';
import { performance } from 'node:perf_hooks';
import bcrypt from 'bcryptjs';
import { acceptablePassword } from './identity-values.js';

export async function createPasswords(cost) {
  const dummyHash = await bcrypt.hash(randomBytes(32).toString('hex'), cost);
  return {
    hash(password) {
      if (!acceptablePassword(password))
        throw new Error('Invalid password input');
      return bcrypt.hash(password, cost);
    },
    async matches(password, hash) {
      const valid = acceptablePassword(password);
      const matches = await bcrypt.compare(
        valid ? password : 'invalid-password-input',
        hash || dummyHash,
      );
      return Boolean(hash && valid && matches);
    },
  };
}

export async function measureBcrypt(cost) {
  const password = randomBytes(32).toString('hex');
  const start = performance.now();
  await bcrypt.hash(password, cost);
  return Math.round(performance.now() - start);
}
