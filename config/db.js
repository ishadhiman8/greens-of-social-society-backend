import dns from 'dns';
import mongoose from 'mongoose';

let listenersRegistered = false;
let retryTimer = null;
let connectingPromise = null;

export function isDbConnected() {
  return mongoose.connection.readyState === 1;
}

export async function connectDB() {
  if (isDbConnected()) return true;
  if (connectingPromise) return connectingPromise;

  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/greens_social_society';

  if (uri.startsWith('mongodb+srv://')) {
    // Use public DNS resolvers when local ISP DNS rejects SRV records (ignored if restricted).
    try {
      dns.setServers(['8.8.8.8', '1.1.1.1']);
    } catch {
      // Ignore if environment disallows overriding DNS servers
    }
  }

  if (!listenersRegistered) {
    listenersRegistered = true;

    mongoose.connection.on('connected', () => {
      if (retryTimer) {
        clearTimeout(retryTimer);
        retryTimer = null;
      }
      console.log('MongoDB connected successfully.');
    });

    mongoose.connection.on('disconnected', () => {
      if (!process.env.VERCEL) scheduleReconnect();
    });

    mongoose.connection.on('error', (err) => {
      console.error('MongoDB connection error:', err.message);
    });
  }

  connectingPromise = (async () => {
    try {
      await mongoose.connect(uri, {
        serverSelectionTimeoutMS: 5000,
      });
      return true;
    } catch (err) {
      console.warn(
        'MongoDB is not reachable right now. Database-backed routes will return 503 until MongoDB is running:',
        err.message
      );
      if (!process.env.VERCEL) scheduleReconnect();
      return false;
    } finally {
      connectingPromise = null;
    }
  })();

  return connectingPromise;
}

function scheduleReconnect() {
  if (retryTimer || isDbConnected()) return;
  retryTimer = setTimeout(() => {
    retryTimer = null;
    if (!isDbConnected() && mongoose.connection.readyState === 0) {
      connectDB();
    }
  }, 5000);
}
