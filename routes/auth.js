import crypto from 'crypto';
import express from 'express';
import jwt from 'jsonwebtoken';
import { isDbConnected } from '../config/db.js';
import AdminAccount from '../models/AdminAccount.js';
import { isAuthConfigured, requireAdmin, requireDb } from '../middleware/auth.js';

const router = express.Router();

function getConfiguredAdminUsername() {
  return String(process.env.ADMIN_USERNAME || 'admin@greensofsocialsociety.in')
    .trim()
    .toLowerCase();
}

function safeCompare(a, b) {
  const hashA = crypto.createHash('sha256').update(String(a)).digest();
  const hashB = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function digestValue(val) {
  return crypto.createHash('sha256').update(String(val)).digest('hex');
}

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const derived = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return { salt, hash: derived };
}

function verifyPassword(password, salt, expectedHash) {
  const actualBuf = crypto.scryptSync(String(password), String(salt), 64);
  const expectedBuf = Buffer.from(String(expectedHash), 'hex');
  if (actualBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

export async function ensureAdminAccount() {
  if (!isDbConnected()) return null;
  const targetUsername = getConfiguredAdminUsername();
  const initialPassword = String(process.env.ADMIN_PASSWORD || '');
  const envDigest = initialPassword ? digestValue(initialPassword) : '';

  let account = await AdminAccount.findOne({ username: targetUsername });
  if (!account) {
    // Migrate legacy single-account record if present
    account = await AdminAccount.findOne();
  }

  if (account) {
    let changed = false;
    if (account.username !== targetUsername) {
      account.username = targetUsername;
      changed = true;
    }
    // Sync password if ADMIN_PASSWORD in backend/.env was updated
    if (envDigest && account.envPasswordDigest !== envDigest) {
      const { salt, hash } = hashPassword(initialPassword);
      account.passwordSalt = salt;
      account.passwordHash = hash;
      account.envPasswordDigest = envDigest;
      changed = true;
    }
    if (changed) await account.save();
    return account;
  }

  if (!initialPassword) return null;

  const { salt, hash } = hashPassword(initialPassword);
  account = await AdminAccount.create({
    username: targetUsername,
    passwordSalt: salt,
    passwordHash: hash,
    envPasswordDigest: envDigest,
  });
  return account;
}

router.post('/login', async (req, res) => {
  if (!isAuthConfigured()) {
    return res.status(503).json({
      ok: false,
      code: 'AUTH_NOT_CONFIGURED',
      message:
        'Admin authentication is not configured. Set ADMIN_USERNAME, ADMIN_PASSWORD, and JWT_SECRET in backend/.env.',
    });
  }

  const username = String(req.body?.username || '').trim().toLowerCase();
  const password = String(req.body?.password || '');

  if (!username || !password) {
    return res.status(400).json({
      ok: false,
      code: 'VALIDATION_ERROR',
      message: 'Admin ID and password are required.',
    });
  }

  const expectedUsername = getConfiguredAdminUsername();
  const validUser = safeCompare(username, expectedUsername);

  let validPass = false;
  if (isDbConnected()) {
    try {
      const account = await ensureAdminAccount();
      if (account) {
        validPass = verifyPassword(password, account.passwordSalt, account.passwordHash);
      } else {
        validPass = safeCompare(password, process.env.ADMIN_PASSWORD);
      }
    } catch (err) {
      console.error('Admin password verification error:', err);
      return res.status(500).json({
        ok: false,
        message: 'Failed to verify admin credentials.',
      });
    }
  } else {
    validPass = safeCompare(password, process.env.ADMIN_PASSWORD);
  }

  if (!validUser || !validPass) {
    return res.status(401).json({
      ok: false,
      code: 'INVALID_CREDENTIALS',
      message: 'Invalid admin ID or password.',
    });
  }

  const token = jwt.sign(
    {
      sub: expectedUsername,
      role: 'admin',
    },
    process.env.JWT_SECRET,
    { expiresIn: '12h' }
  );

  return res.json({
    ok: true,
    token,
    admin: {
      username: expectedUsername,
      role: 'admin',
    },
  });
});

router.get('/me', requireAdmin, (req, res) => {
  res.json({
    ok: true,
    admin: {
      username: getConfiguredAdminUsername(),
      role: req.admin.role,
    },
  });
});

router.post('/change-password', requireAdmin, requireDb, async (req, res) => {
  const currentPassword = String(req.body?.currentPassword || '');
  const newPassword = String(req.body?.newPassword || '');
  const confirmPassword =
    req.body?.confirmPassword !== undefined ? String(req.body.confirmPassword) : undefined;

  if (!currentPassword) {
    return res.status(400).json({
      ok: false,
      message: 'Current password is required.',
    });
  }

  if (newPassword.length < 6) {
    return res.status(400).json({
      ok: false,
      message: 'New password must be at least 6 characters.',
    });
  }

  if (confirmPassword !== undefined && newPassword !== confirmPassword) {
    return res.status(400).json({
      ok: false,
      message: 'New password and confirm password do not match.',
    });
  }

  try {
    const account = await ensureAdminAccount();
    if (!account) {
      return res.status(500).json({
        ok: false,
        message: 'Admin account could not be loaded.',
      });
    }

    const matchesCurrent = verifyPassword(
      currentPassword,
      account.passwordSalt,
      account.passwordHash
    );
    if (!matchesCurrent) {
      return res.status(400).json({
        ok: false,
        message: 'Current password is incorrect.',
      });
    }

    const { salt, hash } = hashPassword(newPassword);
    account.passwordSalt = salt;
    account.passwordHash = hash;
    await account.save();

    return res.json({
      ok: true,
      message: 'Admin password updated successfully.',
    });
  } catch (err) {
    console.error('Change password error:', err);
    return res.status(500).json({
      ok: false,
      message: 'Failed to update admin password.',
    });
  }
});

export default router;
