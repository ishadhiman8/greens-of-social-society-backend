import express from 'express';
import mongoose from 'mongoose';
import GalleryItem, { GALLERY_CATEGORIES } from '../models/GalleryItem.js';
import { optionalAdmin, requireAdmin, requireDb } from '../middleware/auth.js';
import { deleteUploadedFileIfLocal } from '../utils/uploadFiles.js';

const router = express.Router();

const DEFAULT_GALLERY_ITEMS = [
  {
    title: 'Community Awareness & Public Gathering',
    category: 'Community Events',
    image: '/photos/community-awareness-1.jpg',
    isDocumentedPhoto: true,
    caption:
      'Large community gathering under tented outreach pandal with local residents and women participants.',
    displayOrder: 1,
  },
  {
    title: "Women's Needlework & Embroidery Session",
    category: "Women's Empowerment",
    image: '/photos/women-embroidery-class.jpg',
    isDocumentedPhoto: true,
    caption: 'Women trainees practicing hands-on needlework and embroidery skills together.',
    displayOrder: 2,
  },
  {
    title: 'Greens of Social Society Stage Program',
    category: 'Community Events',
    image: '/photos/ngo-stage-banner.jpg',
    isDocumentedPhoto: true,
    caption:
      'Dais seating under the GREENS OF SOCIAL SOCIETY banner with organizers and community guests.',
    displayOrder: 3,
  },
  {
    title: 'Vocational Stitching Workshop',
    category: "Women's Empowerment",
    image: '/photos/women-stitching-workshop.jpg',
    isDocumentedPhoto: true,
    caption: 'Trainees seated in a group tailoring and craft session.',
    displayOrder: 4,
  },
  {
    title: 'Trainees Holding Completion Documents',
    category: 'Education & Training',
    image: '/photos/women-certificate-cohort.jpg',
    isDocumentedPhoto: true,
    caption: 'Founder Chairman Jabir Ali Varis with women trainees displaying program certificates.',
    displayOrder: 5,
  },
  {
    title: 'Independence Day Civic Outreach',
    category: 'Social Activities',
    image: '/photos/civic-independence-event.jpg',
    isDocumentedPhoto: true,
    caption: 'Civic ceremony and public felicitation alongside local police officials.',
    displayOrder: 6,
  },
  {
    title: 'Community Hall Awareness Convention',
    category: 'Community Events',
    image: '/photos/community-gathering-hall.jpg',
    isDocumentedPhoto: true,
    caption: 'Packed auditorium gathering of families, women, and youth for community outreach.',
    displayOrder: 7,
  },
  {
    title: 'Skill Learning Circle for Girls & Women',
    category: 'Education & Training',
    image: '/photos/women-learning-circle.jpg',
    isDocumentedPhoto: true,
    caption: 'Guided classroom reading and craft instruction session.',
    displayOrder: 8,
  },
  {
    title: 'Volunteer Team & Community Award Dais',
    category: 'Social Activities',
    image: '/photos/awards-volunteers-stage.jpg',
    isDocumentedPhoto: true,
    caption:
      'Green-uniformed NGO volunteers during a public recognition and distribution ceremony.',
    displayOrder: 9,
  },
  {
    title: 'Training Centre Ribbon-Cutting Inauguration',
    category: "Women's Empowerment",
    image: '/photos/centre-inauguration-1.jpg',
    isDocumentedPhoto: true,
    caption: 'Inaugurating a community skill training centre with local participants.',
    displayOrder: 10,
  },
  {
    title: 'Handicraft & Tailoring Practice Session',
    category: "Women's Empowerment",
    image: '/photos/women-craft-training.jpg',
    isDocumentedPhoto: true,
    caption: 'Participants engaged in group craft and vocational skill practice.',
    displayOrder: 11,
  },
  {
    title: 'Community Group Outreach with Officials',
    category: 'Social Activities',
    image: '/photos/civic-group-outreach.jpg',
    isDocumentedPhoto: true,
    caption: 'Outdoor community group gathering alongside civic and law enforcement officials.',
    displayOrder: 12,
  },
  {
    title: 'Youth & Community Trophy Felicitation',
    category: 'Sports Activities',
    image: '/photos/trophy-felicitation.jpg',
    isDocumentedPhoto: true,
    caption: 'Presenting a trophy on stage during a community encouragement ceremony.',
    displayOrder: 13,
  },
  {
    title: 'Stage Cultural & Community Recognition',
    category: 'Cultural Programs',
    image: '/photos/stage-recognition.jpg',
    isDocumentedPhoto: true,
    caption: 'Community stage program featuring floral welcome and participant recognition.',
    displayOrder: 14,
  },
  {
    title: 'Women Trainees Cohort Portrait',
    category: 'Education & Training',
    image: '/photos/women-trainees-group.jpg',
    isDocumentedPhoto: true,
    caption: 'Group photograph of women learners with NGO leadership.',
    displayOrder: 15,
  },
  {
    title: 'Community Dialogue & Planning Meet',
    category: 'Social Activities',
    image: '/photos/community-dialogue.jpg',
    isDocumentedPhoto: true,
    caption: 'Local volunteers and community representatives discussing outreach initiatives.',
    displayOrder: 16,
  },
];

let seedAttempted = false;

export async function seedDefaultGalleryIfEmpty() {
  if (seedAttempted || mongoose.connection.readyState !== 1) return;
  seedAttempted = true;
  try {
    const metaCol = mongoose.connection.db.collection('app_meta');
    const seededFlag = await metaCol.findOne({ _id: 'gallery_initial_seed' });
    if (seededFlag) return;

    const existingCount = await GalleryItem.countDocuments();
    if (existingCount === 0) {
      await GalleryItem.insertMany(DEFAULT_GALLERY_ITEMS);
      console.log(`Seeded ${DEFAULT_GALLERY_ITEMS.length} default gallery items into MongoDB.`);
    }
    await metaCol.updateOne(
      { _id: 'gallery_initial_seed' },
      { $set: { seededAt: new Date() } },
      { upsert: true }
    );
  } catch (err) {
    seedAttempted = false;
    console.warn('Could not seed default gallery items:', err.message);
  }
}

function sanitizeGalleryPayload(body) {
  const title = String(body?.title || '').trim();
  const category = GALLERY_CATEGORIES.includes(body?.category)
    ? body.category
    : 'Community Events';
  const image = String(body?.image || '').trim();
  const illustration = String(body?.illustration || '').trim();
  const isDocumentedPhoto =
    body?.isDocumentedPhoto === undefined ? true : Boolean(body.isDocumentedPhoto);
  const caption = String(body?.caption || '').trim();
  const displayOrder = Number.isFinite(Number(body?.displayOrder))
    ? Number(body.displayOrder)
    : 0;
  const isActive = body?.isActive === undefined ? true : Boolean(body.isActive);

  const errors = {};
  if (!image && !illustration) {
    errors.image = 'Please upload an image or provide a valid image URL.';
  } else if (image && !/^(https?:\/\/|\/)/.test(image)) {
    errors.image = 'Image URL must start with http://, https://, or /.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    data: {
      title,
      category,
      image,
      illustration,
      isDocumentedPhoto: Boolean(image) ? isDocumentedPhoto : false,
      caption,
      displayOrder,
      isActive,
    },
  };
}

// Public: list active gallery items (or all if authenticated admin passes ?all=true)
router.get('/', optionalAdmin, requireDb, async (req, res) => {
  try {
    await seedDefaultGalleryIfEmpty();
    const showAll = req.query.all === 'true' && Boolean(req.admin);
    const filter = showAll ? {} : { isActive: true };

    if (req.query.category && GALLERY_CATEGORIES.includes(req.query.category)) {
      filter.category = req.query.category;
    }

    const items = await GalleryItem.find(filter)
      .sort({ displayOrder: 1, createdAt: -1 })
      .lean();

    return res.json({
      ok: true,
      items,
    });
  } catch (err) {
    console.error('Fetch gallery items error:', err);
    return res.status(500).json({
      ok: false,
      message: 'Failed to load gallery items.',
    });
  }
});

// Admin: Create gallery image item
router.post('/', requireAdmin, requireDb, async (req, res) => {
  const { valid, errors, data } = sanitizeGalleryPayload(req.body);
  if (!valid) {
    return res.status(400).json({
      ok: false,
      code: 'VALIDATION_ERROR',
      message: 'Please correct the highlighted gallery fields.',
      errors,
    });
  }

  try {
    const item = await GalleryItem.create(data);
    return res.status(201).json({
      ok: true,
      message: 'Gallery image added successfully.',
      item,
    });
  } catch (err) {
    console.error('Create gallery item error:', err);
    return res.status(500).json({
      ok: false,
      message: 'Failed to create gallery item.',
    });
  }
});

// Admin: Update gallery image item
router.put('/:id', requireAdmin, requireDb, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ ok: false, message: 'Invalid gallery item ID.' });
  }

  const { valid, errors, data } = sanitizeGalleryPayload(req.body);
  if (!valid) {
    return res.status(400).json({
      ok: false,
      code: 'VALIDATION_ERROR',
      message: 'Please correct the highlighted gallery fields.',
      errors,
    });
  }

  try {
    const existing = await GalleryItem.findById(req.params.id).lean();
    if (!existing) {
      return res.status(404).json({ ok: false, message: 'Gallery item not found.' });
    }

    const item = await GalleryItem.findByIdAndUpdate(req.params.id, data, {
      new: true,
      runValidators: true,
    });

    if (existing.image && existing.image !== data.image) {
      await deleteUploadedFileIfLocal(existing.image);
    }

    return res.json({
      ok: true,
      message: 'Gallery image updated successfully.',
      item,
    });
  } catch (err) {
    console.error('Update gallery item error:', err);
    return res.status(500).json({
      ok: false,
      message: 'Failed to update gallery item.',
    });
  }
});

// Admin: Delete gallery image item (also removes file from backend/upload)
router.delete('/:id', requireAdmin, requireDb, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ ok: false, message: 'Invalid gallery item ID.' });
  }

  try {
    const deleted = await GalleryItem.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ ok: false, message: 'Gallery item not found.' });
    }
    await deleteUploadedFileIfLocal(deleted.image);
    return res.json({
      ok: true,
      message: 'Gallery image deleted successfully.',
      deletedId: req.params.id,
    });
  } catch (err) {
    console.error('Delete gallery item error:', err);
    return res.status(500).json({
      ok: false,
      message: 'Failed to delete gallery item.',
    });
  }
});

export default router;
