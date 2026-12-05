import express from 'express';
import { requireAdmin } from '../middleware/auth.js';
import { saveUploadedImage } from '../utils/uploadFiles.js';

const router = express.Router();

router.post('/', requireAdmin, async (req, res) => {
  try {
    const url = await saveUploadedImage(req.body?.dataUrl, req.body?.filename);
    return res.status(201).json({
      ok: true,
      url,
    });
  } catch (err) {
    const status = err.statusCode || 500;
    if (status >= 500) {
      console.error('Image upload error:', err);
    }
    return res.status(status).json({
      ok: false,
      message: err.message || 'Failed to save uploaded image.',
    });
  }
});

export default router;
