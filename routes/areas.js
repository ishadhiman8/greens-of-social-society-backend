import express from 'express';
import mongoose from 'mongoose';
import AreaProgram, { AREA_CATEGORIES, AREA_TYPES } from '../models/AreaProgram.js';
import { optionalAdmin, requireAdmin, requireDb } from '../middleware/auth.js';
import { deleteUploadedFileIfLocal } from '../utils/uploadFiles.js';

const router = express.Router();

const DEFAULT_AREA_PROGRAMS = [
  // Regional Area — Beauty & Personal Care
  {
    title: 'Beauty Parlour',
    description:
      'Foundational salon skills, skincare basics, hygiene standards, and client service orientation.',
    area: 'regional',
    categoryId: 'beauty',
    photo: '/photos/women-certificate-cohort.jpg',
    illustration: 'beauty',
    displayOrder: 1,
  },
  {
    title: 'Mehndi',
    description:
      'Traditional and contemporary henna artistry techniques for festive and bridal occasions.',
    area: 'regional',
    categoryId: 'beauty',
    photo: '/photos/women-craft-training.jpg',
    illustration: 'beauty',
    displayOrder: 2,
  },
  {
    title: 'Hair Styling',
    description:
      'Practical hair care, cutting, braiding, and styling techniques for salon or freelance work.',
    area: 'regional',
    categoryId: 'beauty',
    photo: '/photos/women-trainees-group.jpg',
    illustration: 'beauty',
    displayOrder: 3,
  },
  {
    title: 'Makeup',
    description:
      'Cosmetic application fundamentals, skin-tone preparation, and occasion-ready looks.',
    area: 'regional',
    categoryId: 'beauty',
    photo: '/photos/centre-inauguration-1.jpg',
    illustration: 'beauty',
    displayOrder: 4,
  },
  {
    title: 'Jewellery Making',
    description:
      'Creative handcrafted jewellery design and assembly suitable for home-based micro-enterprise.',
    area: 'regional',
    categoryId: 'beauty',
    photo: '/photos/women-embroidery-class.jpg',
    illustration: 'beauty',
    displayOrder: 5,
  },
  {
    title: 'Beauty and Modelling',
    description:
      'Poise, grooming, presentation confidence, and stage-readiness fundamentals.',
    area: 'regional',
    categoryId: 'beauty',
    photo: '/photos/stage-recognition.jpg',
    illustration: 'culture',
    displayOrder: 6,
  },
  // Regional Area — Vocational Training
  {
    title: 'Stitching',
    description:
      'Garment stitching techniques from basic seams to everyday wear construction.',
    area: 'regional',
    categoryId: 'vocational',
    photo: '/photos/women-stitching-workshop.jpg',
    illustration: 'vocational',
    displayOrder: 7,
  },
  {
    title: 'Embroidery',
    description:
      'Decorative needlework and traditional motif stitching for apparel and home textiles.',
    area: 'regional',
    categoryId: 'vocational',
    photo: '/photos/women-embroidery-class.jpg',
    illustration: 'vocational',
    displayOrder: 8,
  },
  {
    title: 'Knitting',
    description:
      'Hand-knitting patterns and woollen craft skills for seasonal household income.',
    area: 'regional',
    categoryId: 'vocational',
    photo: '/photos/women-learning-circle.jpg',
    illustration: 'vocational',
    displayOrder: 9,
  },
  {
    title: 'Tailoring',
    description:
      'Measurement, pattern drafting, cutting, and custom garment fitting skills.',
    area: 'regional',
    categoryId: 'vocational',
    photo: '/photos/women-skill-session.jpg',
    illustration: 'vocational',
    displayOrder: 10,
  },
  {
    title: 'Computer Training',
    description:
      'Essential computer literacy, office tools, and digital familiarity for students and job seekers.',
    area: 'regional',
    categoryId: 'vocational',
    photo: '/photos/women-classroom-training.jpg',
    illustration: 'education',
    displayOrder: 11,
  },
  {
    title: 'Food Preservation',
    description:
      'Safe household methods for preserving fruits and seasonal produce to reduce waste.',
    area: 'regional',
    categoryId: 'vocational',
    photo: '/photos/program-food-preservation.jpg',
    illustration: 'food',
    displayOrder: 12,
  },
  {
    title: 'Papad & Pickle Making',
    description:
      'Hygienic small-batch preparation and packaging of traditional papad and pickles.',
    area: 'regional',
    categoryId: 'vocational',
    photo: '/photos/program-papad-pickle.jpg',
    illustration: 'food',
    displayOrder: 13,
  },
  {
    title: 'Incense Stick Making',
    description:
      'Cottage-scale incense stick rolling, fragrance blending, and drying practices.',
    area: 'regional',
    categoryId: 'vocational',
    photo: '/photos/program-incense-stick.jpg',
    illustration: 'craft',
    displayOrder: 14,
  },
  {
    title: 'Candle Making',
    description:
      'Moulded and decorative candle crafting suitable for festive and local markets.',
    area: 'regional',
    categoryId: 'vocational',
    photo: '/photos/program-candle-making.jpg',
    illustration: 'craft',
    displayOrder: 15,
  },
  {
    title: 'Soap & Cream Making',
    description:
      'Small-batch handmade soap and everyday cream formulation fundamentals.',
    area: 'regional',
    categoryId: 'vocational',
    photo: '/photos/program-soap-cream.jpg',
    illustration: 'craft',
    displayOrder: 16,
  },
  // Working Area — Sports Training
  {
    title: 'Football',
    description:
      'Team drills, stamina building, and field coordination for youth participants.',
    area: 'working',
    categoryId: 'sports',
    photo: '/photos/program-football.jpg',
    illustration: 'sports',
    displayOrder: 17,
  },
  {
    title: 'Badminton',
    description:
      'Footwork, agility, and racket fundamentals for recreational and competitive play.',
    area: 'working',
    categoryId: 'sports',
    photo: '/photos/program-badminton.jpg',
    illustration: 'sports',
    displayOrder: 18,
  },
  {
    title: 'Cricket',
    description:
      'Batting, bowling, fielding basics, and team sportsmanship.',
    area: 'working',
    categoryId: 'sports',
    photo: '/photos/program-cricket.jpg',
    illustration: 'sports',
    displayOrder: 19,
  },
  {
    title: 'Gym',
    description:
      'Guided physical conditioning, strength routines, and fitness discipline.',
    area: 'working',
    categoryId: 'sports',
    photo: '/photos/program-gym.jpg',
    illustration: 'sports',
    displayOrder: 20,
  },
  {
    title: 'Yoga',
    description:
      'Posture, breathing exercises, and holistic mind-body wellness practices.',
    area: 'working',
    categoryId: 'sports',
    photo: '/photos/program-yoga.jpg',
    illustration: 'yoga',
    displayOrder: 21,
  },
  // Cultural Training
  {
    title: 'Dance',
    description:
      'Rhythm, choreography, and cultural performance skills for youth and community events.',
    area: 'cultural',
    categoryId: 'cultural',
    photo: '/photos/program-dance.jpg',
    illustration: 'culture',
    displayOrder: 22,
  },
  {
    title: 'Painting',
    description:
      'Drawing, colour composition, and expressive visual art techniques.',
    area: 'cultural',
    categoryId: 'cultural',
    photo: '/photos/program-painting.jpg',
    illustration: 'culture',
    displayOrder: 23,
  },
  {
    title: 'Modelling',
    description:
      'Stage presence, posture, camera confidence, and portfolio orientation.',
    area: 'cultural',
    categoryId: 'cultural',
    photo: '/photos/program-modelling.jpg',
    illustration: 'culture',
    displayOrder: 24,
  },
  {
    title: 'Hindi & Bhojpuri Film Acting',
    description:
      'Dialogue delivery, facial expression, and camera-acting basics for regional cinema.',
    area: 'cultural',
    categoryId: 'cultural',
    photo: '/photos/program-film-acting.jpg',
    illustration: 'culture',
    displayOrder: 25,
  },
];

let areasSeedAttempted = false;

export async function seedDefaultAreaProgramsIfEmpty() {
  if (areasSeedAttempted || mongoose.connection.readyState !== 1) return;
  areasSeedAttempted = true;
  try {
    const metaCol = mongoose.connection.db.collection('app_meta');
    const seededFlag = await metaCol.findOne({ _id: 'areas_initial_seed' });
    if (seededFlag) return;

    const existingCount = await AreaProgram.countDocuments();
    if (existingCount === 0) {
      await AreaProgram.insertMany(DEFAULT_AREA_PROGRAMS);
      console.log(`Seeded ${DEFAULT_AREA_PROGRAMS.length} default area programs into MongoDB.`);
    }
    await metaCol.updateOne(
      { _id: 'areas_initial_seed' },
      { $set: { seededAt: new Date() } },
      { upsert: true }
    );
  } catch (err) {
    areasSeedAttempted = false;
    console.warn('Could not seed default area programs:', err.message);
  }
}

function sanitizeAreaPayload(body) {
  const title = String(body?.title || '').trim();
  const description = String(body?.description || '').trim();
  const area = AREA_TYPES.includes(body?.area) ? body.area : 'regional';
  const categoryId = AREA_CATEGORIES.includes(body?.categoryId)
    ? body.categoryId
    : area === 'working'
      ? 'sports'
      : area === 'cultural'
        ? 'cultural'
        : 'vocational';
  const photo = String(body?.photo || '').trim();
  const illustration = String(body?.illustration || '').trim();
  const displayOrder = Number.isFinite(Number(body?.displayOrder))
    ? Number(body.displayOrder)
    : 0;
  const isActive = body?.isActive === undefined ? true : Boolean(body.isActive);

  const errors = {};
  if (title.length < 2) errors.title = 'Program title must be at least 2 characters.';
  if (photo && !/^(https?:\/\/|\/)/.test(photo)) {
    errors.photo = 'Photo URL must start with http://, https://, or /.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    data: {
      title,
      description,
      area,
      categoryId,
      photo,
      illustration: illustration || categoryId,
      displayOrder,
      isActive,
    },
  };
}

// Public: list active area programs (or all if authenticated admin passes ?all=true)
router.get('/', optionalAdmin, requireDb, async (req, res) => {
  try {
    await seedDefaultAreaProgramsIfEmpty();
    const showAll = req.query.all === 'true' && Boolean(req.admin);
    const filter = showAll ? {} : { isActive: true };

    if (req.query.area && AREA_TYPES.includes(req.query.area)) {
      filter.area = req.query.area;
    }
    if (req.query.categoryId && AREA_CATEGORIES.includes(req.query.categoryId)) {
      filter.categoryId = req.query.categoryId;
    }

    const items = await AreaProgram.find(filter)
      .sort({ displayOrder: 1, createdAt: -1 })
      .lean();

    return res.json({
      ok: true,
      items,
    });
  } catch (err) {
    console.error('Fetch area programs error:', err);
    return res.status(500).json({
      ok: false,
      message: 'Failed to load area programs.',
    });
  }
});

// Admin: Create area program
router.post('/', requireAdmin, requireDb, async (req, res) => {
  const { valid, errors, data } = sanitizeAreaPayload(req.body);
  if (!valid) {
    return res.status(400).json({
      ok: false,
      code: 'VALIDATION_ERROR',
      message: 'Please correct the highlighted program fields.',
      errors,
    });
  }

  try {
    const item = await AreaProgram.create(data);
    return res.status(201).json({
      ok: true,
      message: 'Area program added successfully.',
      item,
    });
  } catch (err) {
    console.error('Create area program error:', err);
    return res.status(500).json({
      ok: false,
      message: 'Failed to create area program.',
    });
  }
});

// Admin: Update area program
router.put('/:id', requireAdmin, requireDb, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ ok: false, message: 'Invalid program ID.' });
  }

  const { valid, errors, data } = sanitizeAreaPayload(req.body);
  if (!valid) {
    return res.status(400).json({
      ok: false,
      code: 'VALIDATION_ERROR',
      message: 'Please correct the highlighted program fields.',
      errors,
    });
  }

  try {
    const existing = await AreaProgram.findById(req.params.id).lean();
    if (!existing) {
      return res.status(404).json({ ok: false, message: 'Area program not found.' });
    }

    const item = await AreaProgram.findByIdAndUpdate(req.params.id, data, {
      new: true,
      runValidators: true,
    });

    if (existing.photo && existing.photo !== data.photo) {
      await deleteUploadedFileIfLocal(existing.photo);
    }

    return res.json({
      ok: true,
      message: 'Area program updated successfully.',
      item,
    });
  } catch (err) {
    console.error('Update area program error:', err);
    return res.status(500).json({
      ok: false,
      message: 'Failed to update area program.',
    });
  }
});

// Admin: Delete area program (also removes uploaded photo from backend/upload)
router.delete('/:id', requireAdmin, requireDb, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ ok: false, message: 'Invalid program ID.' });
  }

  try {
    const deleted = await AreaProgram.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ ok: false, message: 'Area program not found.' });
    }
    await deleteUploadedFileIfLocal(deleted.photo);
    return res.json({
      ok: true,
      message: 'Area program deleted successfully.',
      deletedId: req.params.id,
    });
  } catch (err) {
    console.error('Delete area program error:', err);
    return res.status(500).json({
      ok: false,
      message: 'Failed to delete area program.',
    });
  }
});

export default router;
