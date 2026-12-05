import express from 'express';
import mongoose from 'mongoose';
import ManagementMember from '../models/ManagementMember.js';
import { optionalAdmin, requireAdmin, requireDb } from '../middleware/auth.js';
import { deleteUploadedFileIfLocal } from '../utils/uploadFiles.js';

const router = express.Router();

const DEFAULT_MANAGEMENT_SEED = [
  {
    name: 'Jabir Ali Varis',
    designation: 'Founder Chairman (Board of Chairman)',
    badge: 'Executive Leadership',
    photoUrl: '/photos/jabir-ali-varis.jpg',
    bio: 'Leads GREENS OF SOCIAL SOCIETY with a focus on grassroots community welfare, vocational skill development, health awareness outreach, and youth & women empowerment across India.',
    displayOrder: 1,
    isActive: true,
  },
  {
    name: 'Alshifa Bano',
    designation: 'National Senior Women Chairman (Board of Vice Chairman)',
    badge: 'Executive Leadership',
    photoUrl: '/photos/alshifa-bano.jpg',
    bio: 'Guides women-focused development initiatives, vocational livelihood training, and community participation programs for women across the organization’s working areas.',
    displayOrder: 2,
    isActive: true,
  },
];

export async function seedDefaultManagementIfEmpty() {
  try {
    const count = await ManagementMember.countDocuments();
    if (count === 0) {
      await ManagementMember.insertMany(DEFAULT_MANAGEMENT_SEED);
      console.log('Seeded default Management members in MongoDB.');
    }
  } catch (err) {
    console.error('Failed to seed Management members:', err.message);
  }
}

function sanitizeManagementPayload(body) {
  const name = String(body?.name || '').trim();
  const designation = String(body?.designation || '').trim();
  const badge = String(body?.badge || 'Executive Leadership').trim();
  const bio = String(body?.bio || '').trim();
  const photoUrl = String(body?.photoUrl || '').trim();
  const displayOrder = Number.isFinite(Number(body?.displayOrder))
    ? Number(body.displayOrder)
    : 0;
  const isActive = body?.isActive === undefined ? true : Boolean(body.isActive);

  const errors = {};
  if (name.length < 2) errors.name = 'Name must be at least 2 characters.';
  if (designation.length < 2) {
    errors.designation = 'Designation must be at least 2 characters.';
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
      badge: badge || 'Executive Leadership',
      bio,
      photoUrl,
      displayOrder,
      isActive,
    },
  };
}

// Public: list active management members (or all for admin with ?all=true)
router.get('/', optionalAdmin, requireDb, async (req, res) => {
  try {
    const showAll = req.query.all === 'true' && Boolean(req.admin);
    const filter = showAll ? {} : { isActive: true };
    const items = await ManagementMember.find(filter)
      .sort({ displayOrder: 1, createdAt: -1 })
      .lean();

    return res.json({
      ok: true,
      items,
    });
  } catch (err) {
    console.error('Fetch management members error:', err);
    return res.status(500).json({
      ok: false,
      message: 'Failed to load management members.',
    });
  }
});

// Admin: create management member
router.post('/', requireAdmin, requireDb, async (req, res) => {
  const { valid, errors, data } = sanitizeManagementPayload(req.body);
  if (!valid) {
    return res.status(400).json({
      ok: false,
      code: 'VALIDATION_ERROR',
      message: 'Please correct the highlighted management fields.',
      errors,
    });
  }

  try {
    const item = await ManagementMember.create(data);
    return res.status(201).json({
      ok: true,
      message: 'Management member added successfully.',
      item,
    });
  } catch (err) {
    console.error('Create management member error:', err);
    return res.status(500).json({
      ok: false,
      message: 'Failed to save management member.',
    });
  }
});

// Admin: update management member
router.put('/:id', requireAdmin, requireDb, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ ok: false, message: 'Invalid management member ID.' });
  }

  const { valid, errors, data } = sanitizeManagementPayload(req.body);
  if (!valid) {
    return res.status(400).json({
      ok: false,
      code: 'VALIDATION_ERROR',
      message: 'Please correct the highlighted management fields.',
      errors,
    });
  }

  try {
    const existing = await ManagementMember.findById(req.params.id).lean();
    if (!existing) {
      return res.status(404).json({ ok: false, message: 'Management member not found.' });
    }

    const item = await ManagementMember.findByIdAndUpdate(
      req.params.id,
      { $set: data },
      { new: true, runValidators: true }
    ).lean();

    if (existing.photoUrl && existing.photoUrl !== item.photoUrl) {
      await deleteUploadedFileIfLocal(existing.photoUrl);
    }

    return res.json({
      ok: true,
      message: 'Management member updated successfully.',
      item,
    });
  } catch (err) {
    console.error('Update management member error:', err);
    return res.status(500).json({
      ok: false,
      message: 'Failed to update management member.',
    });
  }
});

// Admin: delete management member (and remove local uploaded file)
router.delete('/:id', requireAdmin, requireDb, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ ok: false, message: 'Invalid management member ID.' });
  }

  try {
    const deleted = await ManagementMember.findByIdAndDelete(req.params.id).lean();
    if (!deleted) {
      return res.status(404).json({ ok: false, message: 'Management member not found.' });
    }

    if (deleted.photoUrl) {
      await deleteUploadedFileIfLocal(deleted.photoUrl);
    }

    return res.json({
      ok: true,
      message: 'Management member deleted.',
      id: req.params.id,
    });
  } catch (err) {
    console.error('Delete management member error:', err);
    return res.status(500).json({
      ok: false,
      message: 'Failed to delete management member.',
    });
  }
});

export default router;
