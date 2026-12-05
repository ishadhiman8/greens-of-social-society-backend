import jwt from 'jsonwebtoken';
import { isDbConnected } from '../config/db.js';

export function isAuthConfigured() {
  return Boolean(
    process.env.JWT_SECRET &&
      process.env.ADMIN_USERNAME &&
      process.env.ADMIN_PASSWORD &&
      !process.env.JWT_SECRET.includes('replace-with') &&
      !process.env.ADMIN_PASSWORD.includes('replace-with')
  );
}

function getJwtSecret() {
  return process.env.JWT_SECRET || '';
}

export function requireAdmin(req, res, next) {
  if (!isAuthConfigured()) {
    return res.status(503).json({
      ok: false,
      code: 'AUTH_NOT_CONFIGURED',
      message:
        'Admin credentials and JWT_SECRET must be configured in backend/.env before accessing admin routes.',
    });
  }

  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';

  if (!token) {
    return res.status(401).json({
      ok: false,
      code: 'UNAUTHORIZED',
      message: 'Authentication required. Please log in as admin.',
    });
  }

  try {
    const decoded = jwt.verify(token, getJwtSecret());
    if (decoded.role !== 'admin') {
      return res.status(403).json({
        ok: false,
        code: 'FORBIDDEN',
        message: 'Admin privileges required.',
      });
    }
    req.admin = decoded;
    return next();
  } catch {
    return res.status(401).json({
      ok: false,
      code: 'INVALID_TOKEN',
      message: 'Your admin session has expired or is invalid. Please log in again.',
    });
  }
}

export function optionalAdmin(req, _res, next) {
  if (!isAuthConfigured()) return next();
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token) return next();

  try {
    const decoded = jwt.verify(token, getJwtSecret());
    if (decoded.role === 'admin') {
      req.admin = decoded;
    }
  } catch {
    // Ignore invalid optional token on public read routes
  }
  return next();
}

export function requireDb(_req, res, next) {
  if (!isDbConnected()) {
    return res.status(503).json({
      ok: false,
      code: 'DB_UNAVAILABLE',
      message:
        'MongoDB is currently disconnected. Please ensure MongoDB is running and MONGODB_URI is set in backend/.env.',
    });
  }
  return next();
}
