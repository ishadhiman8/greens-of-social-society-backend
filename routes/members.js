import express from 'express';
import mongoose from 'mongoose';
import Member, { MEMBER_CATEGORIES } from '../models/Member.js';
import { optionalAdmin, requireAdmin, requireDb } from '../middleware/auth.js';
import { deleteUploadedFileIfLocal } from '../utils/uploadFiles.js';

const router = express.Router();

function sanitizeMemberPayload(body) {
  const name = String(body?.name || '').trim();
  const designation = String(body?.designation || '').trim();
  const category = MEMBER_CATEGORIES.includes(body?.category)
    ? body.category
    : 'Committee Member';
  const location = String(body?.location || '').trim();
  const phone = String(body?.phone || '').trim();
  const email = String(body?.email || '').trim().toLowerCase();
  const bio = String(body?.bio || '').trim();
  const photoUrl = String(body?.photoUrl || '').trim();
  const displayOrder = Number.isFinite(Number(body?.displayOrder))
    ? Number(body.displayOrder)
    : 0;
  const isActive = body?.isActive === undefined ? true : Boolean(body.isActive);

  const errors = {};
  if (name.length < 2) errors.name = 'Member name must be at least 2 characters.';
  if (designation.length < 2) {
    errors.designation = 'Designation must be at least 2 characters.';
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = 'Please enter a valid email address.';
  }
  if (phone && !/^[0-9+\-\s()]{7,20}$/.test(phone)) {
    errors.phone = 'Please enter a valid phone number.';
  }
  if (photoUrl && !/^(https?:\/\/|\/)/.test(photoUrl)) {
    errors.photoUrl = 'Photo URL must start with http://, https://, or /.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    data: {
      name,
      designation,
      category,
      location,
      phone,
      email,
      bio,
      photoUrl,
      displayOrder,
      isActive,
    },
  };
}

// Public: list active members (or all members if authenticated admin passes ?all=true)
router.get('/', optionalAdmin, requireDb, async (req, res) => {
  try {
    const showAll = req.query.all === 'true' && Boolean(req.admin);
    const filter = showAll ? {} : { isActive: true };

    if (req.query.category && MEMBER_CATEGORIES.includes(req.query.category)) {
      filter.category = req.query.category;
    }

    const members = await Member.find(filter)
      .sort({ displayOrder: 1, createdAt: -1 })
      .lean();

    return res.json({
      ok: true,
      members,
    });
  } catch (err) {
    console.error('Fetch members error:', err);
    return res.status(500).json({
      ok: false,
      message: 'Failed to load members.',
    });
  }
});

// Public: single active member (or any if admin)
router.get('/:id', optionalAdmin, requireDb, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ ok: false, message: 'Invalid member ID.' });
  }

  try {
    const member = await Member.findById(req.params.id).lean();
    if (!member || (!member.isActive && !req.admin)) {
      return res.status(404).json({ ok: false, message: 'Member not found.' });
    }
    return res.json({ ok: true, member });
  } catch (err) {
    console.error('Fetch single member error:', err);
    return res.status(500).json({ ok: false, message: 'Failed to fetch member.' });
  }
});

// Admin: Create member
router.post('/', requireAdmin, requireDb, async (req, res) => {
  const { valid, errors, data } = sanitizeMemberPayload(req.body);
  if (!valid) {
    return res.status(400).json({
      ok: false,
      code: 'VALIDATION_ERROR',
      message: 'Please correct the highlighted member fields.',
      errors,
    });
  }

  try {
    const member = await Member.create(data);
    return res.status(201).json({
      ok: true,
      message: 'Member added successfully.',
      member,
    });
  } catch (err) {
    console.error('Create member error:', err);
    return res.status(500).json({
      ok: false,
      message: 'Failed to create member.',
    });
  }
});

// Admin: Update member
router.put('/:id', requireAdmin, requireDb, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ ok: false, message: 'Invalid member ID.' });
  }

  const { valid, errors, data } = sanitizeMemberPayload(req.body);
  if (!valid) {
    return res.status(400).json({
      ok: false,
      code: 'VALIDATION_ERROR',
      message: 'Please correct the highlighted member fields.',
      errors,
    });
  }

  try {
    const existing = await Member.findById(req.params.id).lean();
    if (!existing) {
      return res.status(404).json({ ok: false, message: 'Member not found.' });
    }

    const member = await Member.findByIdAndUpdate(req.params.id, data, {
      new: true,
      runValidators: true,
    });

    if (existing.photoUrl && existing.photoUrl !== data.photoUrl) {
      await deleteUploadedFileIfLocal(existing.photoUrl);
    }

    return res.json({
      ok: true,
      message: 'Member updated successfully.',
      member,
    });
  } catch (err) {
    console.error('Update member error:', err);
    return res.status(500).json({
      ok: false,
      message: 'Failed to update member.',
    });
  }
});

// Admin: Delete member (also removes uploaded photo from backend/upload)
router.delete('/:id', requireAdmin, requireDb, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ ok: false, message: 'Invalid member ID.' });
  }

  try {
    const deleted = await Member.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ ok: false, message: 'Member not found.' });
    }
    await deleteUploadedFileIfLocal(deleted.photoUrl);
    return res.json({
      ok: true,
      message: 'Member deleted successfully.',
      deletedId: req.params.id,
    });
  } catch (err) {
    console.error('Delete member error:', err);
    return res.status(500).json({
      ok: false,
      message: 'Failed to delete member.',
    });
  }
});

export default router;
