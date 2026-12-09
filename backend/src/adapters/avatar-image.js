import sharp from 'sharp';
import { avatarTypes } from './private-media.js';
import { IdentityError } from '../utils/identity-error.js';

export const maxAvatarBytes = 5 * 1024 * 1024;

export async function decodeAvatar(file) {
  if (file.buffer.length > maxAvatarBytes) throw new IdentityError(413);
  try {
    const image = sharp(file.buffer, {
      limitInputPixels: 16000000,
      failOn: 'warning',
      animated: false,
    });
    const { format, pages = 1 } = await image.metadata();
    if (
      !Object.hasOwn(avatarTypes, format) ||
      avatarTypes[format] !== file.mimetype ||
      pages !== 1
    ) {
      throw new Error('Invalid image format');
    }
    const bytes = await image
      .autoOrient()
      .resize({
        width: 1024,
        height: 1024,
        fit: 'inside',
        withoutEnlargement: true,
      })
      .toFormat(format)
      .toBuffer();
    return { bytes, format };
  } catch {
    throw new IdentityError(415, {
      message: 'Upload a valid JPEG, PNG, or WebP image.',
    });
  }
}
