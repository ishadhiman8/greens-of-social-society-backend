import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { connectDB, isDbConnected } from './config/db.js';
import { isAuthConfigured } from './middleware/auth.js';
import authRoutes, { ensureAdminAccount } from './routes/auth.js';
import membersRoutes from './routes/members.js';
import managementRoutes, { seedDefaultManagementIfEmpty } from './routes/management.js';
import contactRoutes from './routes/contact.js';
import galleryRoutes, { seedDefaultGalleryIfEmpty } from './routes/gallery.js';
import areasRoutes, { seedDefaultAreaProgramsIfEmpty } from './routes/areas.js';
import uploadRoutes from './routes/upload.js';
import { getUploadedFileFromDb } from './utils/uploadFiles.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '.env') });

const app = express();
const PORT = process.env.PORT || 5000;
const SITE_URL = (process.env.SITE_URL || 'https://greensofsocialsociety.in').replace(/\/$/, '');

// Trust reverse proxy headers (X-Forwarded-Proto: https) in production hosting
app.set('trust proxy', 1);

const DEFAULT_ALLOWED_ORIGINS = [
  'https://greensofsocialsociety.in',
  'https://www.greensofsocialsociety.in',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
];

const envOrigins = String(process.env.CORS_ORIGIN || '')
  .split(',')
  .map((origin) => origin.trim().replace(/\/$/, ''))
  .filter(Boolean);

const allowedOrigins = Array.from(new Set([...DEFAULT_ALLOWED_ORIGINS, ...envOrigins]));

const corsOptions = {
  origin(origin, callback) {
    if (!origin) return callback(null, true);
    const normalized = origin.replace(/\/$/, '');
    if (allowedOrigins.includes(normalized) || /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(normalized)) {
      return callback(null, true);
    }
    return callback(null, false);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  optionsSuccessStatus: 204,
};

app.use(cors(corsOptions));
app.options('*', cors(corsOptions));
app.use(express.json({ limit: '2mb' }));

// Ensure MongoDB connection is ready on serverless cold starts
app.use(async (req, _res, next) => {
  if (!isDbConnected() && (req.path.startsWith('/api') || req.path.startsWith('/upload'))) {
    await connectDB();
  }
  next();
});

app.use('/upload', express.static(path.join(__dirname, 'upload')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.get('/upload/:filename', async (req, res, next) => {
  try {
    const fileDoc = await getUploadedFileFromDb(req.params.filename);
    if (!fileDoc) return next();
    res.set('Content-Type', fileDoc.contentType);
    res.set('Cache-Control', 'public, max-age=31536000, immutable');
    return res.send(fileDoc.data.buffer ? Buffer.from(fileDoc.data.buffer) : fileDoc.data);
  } catch (err) {
    return next(err);
  }
});

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    siteUrl: SITE_URL,
    environment: process.env.NODE_ENV || 'development',
    database: isDbConnected() ? 'connected' : 'disconnected',
    databaseName: isDbConnected() ? mongoose.connection.name : null,
    adminAuthConfigured: isAuthConfigured(),
  });
});

if (process.env.VERCEL && !process.env.SERVE_FRONTEND) {
  app.get('/', (_req, res) => {
    res.json({
      ok: true,
      service: 'GREENS OF SOCIAL SOCIETY API',
      health: '/api/health',
    });
  });
}

app.use('/api/auth', authRoutes);
app.use('/api/members', membersRoutes);
app.use('/api/management', managementRoutes);
app.use('/api/gallery', galleryRoutes);
app.use('/api/areas', areasRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/contact', contactRoutes);

if (!process.env.VERCEL && (process.env.NODE_ENV === 'production' || process.env.SERVE_FRONTEND === 'true')) {
  const frontendDistDir = path.resolve(__dirname, '../frontend/dist');
  app.use(express.static(frontendDistDir));
  app.get(/^\/(?!api|upload|uploads).*/, (_req, res) => {
    res.sendFile(path.join(frontendDistDir, 'index.html'));
  });
}

app.use((err, _req, res, _next) => {
  console.error('Unhandled server error:', err);
  res.status(500).json({
    ok: false,
    message: 'Internal server error.',
  });
});

mongoose.connection.on('connected', () => {
  ensureAdminAccount().catch((err) => console.error('Admin account sync error:', err.message));
  seedDefaultManagementIfEmpty();
  seedDefaultGalleryIfEmpty();
  seedDefaultAreaProgramsIfEmpty();
});

connectDB();

if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`GREENS OF SOCIAL SOCIETY backend running on http://localhost:${PORT}`);
  });
}

export default app;
