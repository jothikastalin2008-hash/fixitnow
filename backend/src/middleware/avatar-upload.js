import multer from 'multer';
import { maxAvatarBytes } from '../adapters/avatar-image.js';
import { IdentityError } from '../utils/identity-error.js';

const maxRequestBytes = maxAvatarBytes + 64 * 1024;
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: maxAvatarBytes + 1,
    files: 1,
    fields: 0,
    parts: 2,
    headerPairs: 16,
  },
}).single('file');

export function avatarUpload(req, res, next) {
  if (!req.is('multipart/form-data')) return next(new IdentityError(415));
  if (Number(req.get('Content-Length')) > maxRequestBytes)
    return next(new IdentityError(413));
  let total = 0;
  let rejected = false;
  function count(chunk) {
    total += chunk.length;
    if (total > maxRequestBytes && !rejected) {
      rejected = true;
      res.set('Connection', 'close');
      req.unpipe();
      req.resume();
      next(new IdentityError(413));
    }
  }
  req.on('data', count);
  upload(req, res, (error) => {
    req.off('data', count);
    if (rejected) return;
    if (error?.code === 'LIMIT_FILE_SIZE') return next(new IdentityError(413));
    if (error || !req.file || Object.keys(req.body).length)
      return next(
        new IdentityError(422, {
          fields: { file: 'Choose exactly one image.' },
        }),
      );
    next();
  });
}
