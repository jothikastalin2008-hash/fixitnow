import { randomBytes } from 'node:crypto';
import { mkdir, open, readFile, realpath, unlink } from 'node:fs/promises';
import { isAbsolute, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export const avatarTypes = {
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};
const keyPattern = /^[a-f0-9]{32}\.(jpeg|png|webp)$/;

export async function createPrivateMedia(directory) {
  await mkdir(directory, { recursive: true, mode: 0o700 });
  const root = await realpath(directory);
  const workspace = await realpath(
    fileURLToPath(new URL('../../../', import.meta.url)),
  );
  const location = relative(workspace, root);
  if (
    location !== '..' &&
    !location.startsWith(`..${sep}`) &&
    !isAbsolute(location)
  ) {
    throw new Error('Private media directory resolves inside the repository');
  }

  function pathFor(key) {
    if (!keyPattern.test(key)) throw new Error('Invalid private object key');
    return join(root, key);
  }
  async function remove(key) {
    try {
      await unlink(pathFor(key));
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  }

  return {
    async put({ bytes, format }) {
      const key = `${randomBytes(16).toString('hex')}.${format}`;
      const file = await open(pathFor(key), 'wx', 0o600);
      try {
        await file.writeFile(bytes);
        await file.close();
        return key;
      } catch (error) {
        try {
          await file.close();
        } finally {
          await remove(key);
        }
        throw error;
      }
    },
    async read(key) {
      const bytes = await readFile(pathFor(key));
      return { bytes, contentType: avatarTypes[key.split('.')[1]] };
    },
    remove,
  };
}
