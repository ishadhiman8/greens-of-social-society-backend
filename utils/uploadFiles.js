import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { isDbConnected } from '../config/db.js';
import UploadedFile from '../models/UploadedFile.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const UPLOAD_DIR = path.resolve(__dirname, '../upload');
export const LEGACY_UPLOADS_DIR = path.resolve(__dirname, '../uploads');
export const MAX_IMAGE_BYTES = 500 * 1024; // 500 KB

const MIME_TO_EXT = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

export async function saveUploadedImage(dataUrl, rawName = 'photo') {
  const match = String(dataUrl || '').match(
    /^data:(image\/(?:jpeg|jpg|png|webp|gif));base64,([A-Za-z0-9+/=]+)$/
  );
  if (!match) {
    const err = new Error('Please select a valid JPG, PNG, WebP, or GIF image file.');
    err.statusCode = 400;
    throw err;
  }

  const contentType = match[1] === 'image/jpg' ? 'image/jpeg' : match[1];
  const ext = MIME_TO_EXT[match[1]] || 'jpg';
  const buffer = Buffer.from(match[2], 'base64');

  if (!buffer.length) {
    const err = new Error('Uploaded image file is empty.');
    err.statusCode = 400;
    throw err;
  }

  if (buffer.length > MAX_IMAGE_BYTES) {
    const err = new Error('Image size must not exceed 500 KB.');
    err.statusCode = 400;
    throw err;
  }

  const stem = String(rawName || 'photo').replace(/\.[^.]+$/, '');
  const safeStem =
    stem
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || 'photo';
  const unique = crypto.randomBytes(4).toString('hex');
  const filename = `${Date.now()}-${safeStem}-${unique}.${ext}`;

  // On Vercel serverless (ephemeral/read-only filesystem), persist image in MongoDB.
  // Locally or on persistent servers, store in backend/upload/.
  if (process.env.VERCEL) {
    if (!isDbConnected()) {
      const err = new Error('MongoDB is disconnected. Cannot persist uploaded image.');
      err.statusCode = 503;
      throw err;
    }
    await UploadedFile.create({
      filename,
      contentType,
      data: buffer,
      size: buffer.length,
    });
    return `/upload/${filename}`;
  }

  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  await fs.writeFile(path.join(UPLOAD_DIR, filename), buffer);
  return `/upload/${filename}`;
}

export async function getUploadedFileFromDb(filename) {
  const cleanName = path.basename(String(filename || ''));
  if (!cleanName || !isDbConnected()) return null;
  return UploadedFile.findOne({ filename: cleanName }).lean();
}

export async function deleteUploadedFileIfLocal(fileUrl) {
  const cleanUrl = String(fileUrl || '').trim();
  let targetDir = null;

  if (cleanUrl.startsWith('/upload/')) {
    targetDir = UPLOAD_DIR;
  } else if (cleanUrl.startsWith('/uploads/')) {
    targetDir = LEGACY_UPLOADS_DIR;
  } else {
    return false;
  }

  const filename = path.basename(cleanUrl);
  if (!filename || filename === '.' || filename === '..') return false;

  let deletedAny = false;

  if (isDbConnected()) {
    try {
      const res = await UploadedFile.deleteOne({ filename });
      if (res.deletedCount > 0) deletedAny = true;
    } catch (err) {
      console.warn(`Could not delete DB uploaded file ${filename}:`, err.message);
    }
  }

  if (!process.env.VERCEL) {
    const fullPath = path.join(targetDir, filename);
    try {
      await fs.unlink(fullPath);
      deletedAny = true;
    } catch (err) {
      if (err.code !== 'ENOENT') {
        console.warn(`Could not delete uploaded file ${fullPath}:`, err.message);
      }
    }
  }

  return deletedAny;
}
