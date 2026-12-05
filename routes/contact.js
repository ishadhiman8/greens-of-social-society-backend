import express from 'express';
import mongoose from 'mongoose';
import ContactMessage from '../models/ContactMessage.js';
import { requireAdmin, requireDb } from '../middleware/auth.js';

const router = express.Router();

function validateContactPayload(body) {
  const fullName = String(body?.fullName || '').trim();
  const phone = String(body?.phone || '').trim();
  const email = String(body?.email || '').trim().toLowerCase();
  const subject = String(body?.subject || '').trim();
  const message = String(body?.message || '').trim();

  const errors = {};
  if (fullName.length < 2) errors.fullName = 'Please enter your full name.';
  if (!/^[0-9+\-\s()]{7,18}$/.test(phone)) {
    errors.phone = 'Please enter a valid phone number.';
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = 'Please enter a valid email address.';
  }
  if (subject.length < 3) errors.subject = 'Please provide a subject.';
  if (message.length < 10) {
    errors.message = 'Please enter a message of at least 10 characters.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    data: { fullName, phone, email, subject, message },
  };
}

// Public: submit Contact Us enquiry to MongoDB
router.post('/', requireDb, async (req, res) => {
  const { valid, errors, data } = validateContactPayload(req.body);
  if (!valid) {
    return res.status(400).json({
      ok: false,
      code: 'VALIDATION_ERROR',
      message: 'Please correct the highlighted fields.',
      errors,
    });
  }

  try {
    const saved = await ContactMessage.create(data);
    return res.status(201).json({
      ok: true,
      message:
        'Thank you! Your enquiry has been saved for the GREENS OF SOCIAL SOCIETY coordination team.',
      enquiryId: saved._id,
    });
  } catch (err) {
    console.error('Save contact enquiry error:', err);
    return res.status(500).json({
      ok: false,
      message: 'Unable to save your enquiry right now. Please try again or call 7982050673.',
    });
  }
});

// Admin: list submitted enquiries
router.get('/', requireAdmin, requireDb, async (_req, res) => {
  try {
    const enquiries = await ContactMessage.find().sort({ createdAt: -1 }).lean();
    return res.json({ ok: true, enquiries });
  } catch (err) {
    console.error('List enquiries error:', err);
    return res.status(500).json({ ok: false, message: 'Failed to load enquiries.' });
  }
});

// Admin: update enquiry status
router.patch('/:id', requireAdmin, requireDb, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ ok: false, message: 'Invalid enquiry ID.' });
  }

  const status = req.body?.status === 'reviewed' ? 'reviewed' : 'new';
  try {
    const updated = await ContactMessage.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );
    if (!updated) {
      return res.status(404).json({ ok: false, message: 'Enquiry not found.' });
    }
    return res.json({ ok: true, enquiry: updated });
  } catch (err) {
    console.error('Update enquiry error:', err);
    return res.status(500).json({ ok: false, message: 'Failed to update enquiry.' });
  }
});

// Admin: delete enquiry
router.delete('/:id', requireAdmin, requireDb, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ ok: false, message: 'Invalid enquiry ID.' });
  }

  try {
    const deleted = await ContactMessage.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ ok: false, message: 'Enquiry not found.' });
    }
    return res.json({ ok: true, deletedId: req.params.id });
  } catch (err) {
    console.error('Delete enquiry error:', err);
    return res.status(500).json({ ok: false, message: 'Failed to delete enquiry.' });
  }
});

export default router;
