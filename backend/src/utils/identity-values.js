import { createHash, randomBytes } from 'node:crypto';
import validator from 'validator';

export const roles = ['Resident', 'Staff', 'Admin'];
export const normalizeEmail = (value) => value.trim().toLowerCase();
export const validEmail = (value) =>
  typeof value === 'string' &&
  /^[\x21-\x7e]{1,254}$/.test(value) &&
  validator.isEmail(value, { allow_utf8_local_part: false });
export const validName = (value) =>
  typeof value === 'string' &&
  [...value.trim()].length >= 1 &&
  [...value.trim()].length <= 100 &&
  !/[\p{Cc}\p{Cs}]/u.test(value);
export const acceptablePassword = (value) =>
  typeof value === 'string' &&
  value.isWellFormed() &&
  !value.includes('\0') &&
  [...value].length >= 12 &&
  Buffer.byteLength(value) <= 72;
export const validToken = (value) =>
  typeof value === 'string' && /^[A-Za-z0-9_-]{43}$/.test(value);
export const validId = (value) =>
  typeof value === 'string' &&
  /^[1-9][0-9]{0,18}$/.test(value) &&
  BigInt(value) <= 9223372036854775807n;

export function tokenDigest(token) {
  return createHash('sha256').update(token).digest();
}

export function createActionToken() {
  return randomBytes(32).toString('base64url');
}
