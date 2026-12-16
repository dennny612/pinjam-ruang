import 'dotenv/config';
import express from 'express';
import { createServer } from 'http';
import { Server as SocketServer } from 'socket.io';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import path from 'path';

import { env } from './config/env';
import routes from './routes';
import uploadRoutes from './routes/uploadRoutes';
import { errorMiddleware } from './middleware/errorMiddleware';
import { initSocketHandlers } from './socket/socketHandler';
import { setSocketIO } from './services/bookingService';

// ─── Express App ──────────────────────────────────────────────────────────────
const app = express();

// Back4app berjalan di belakang proxy, jadi Express harus memercayai header X-Forwarded-For
app.set('trust proxy', 1);

const httpServer = createServer(app);

// ─── CORS Origin Checker ──────────────────────────────────────────────────────
const allowedOrigins = [env.CLIENT_URL, 'http://localhost:3000'];

const checkOrigin = (
  origin: string | undefined,
  callback: (err: Error | null, allow?: boolean) => void
) => {
  // izinkan request tanpa origin (Postman, curl) dan origin terdaftar
  if (!origin || allowedOrigins.includes(origin)) {
    return callback(null, true);
  }
  // izinkan URL preview Vercel milik project ini
  if (/^https:\/\/pinjam-ruang-.*\.vercel\.app$/.test(origin)) {
    return callback(null, true);
  }
  callback(new Error('Not allowed by CORS'));
};

// ─── Socket.IO ────────────────────────────────────────────────────────────────
const io = new SocketServer(httpServer, {
  cors: {
    origin: checkOrigin,
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

// Inject io instance into booking service
setSocketIO(io);

// Initialize socket handlers
initSocketHandlers(io);

// ─── Global Middleware ────────────────────────────────────────────────────────
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

app.use(
  cors({
    origin: checkOrigin,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

if (env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// ─── Static Files (Uploaded Images) ──────────────────────────────────────────
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));

// ─── Routes ───────────────────────────────────────────────────────────────────
app.use('/api/upload', uploadRoutes);
app.use('/api', routes);

// ─── 404 Handler ─────────────────────────────────────────────────────────────
app.use((_req, res) => {
  res.status(404).json({
    success: false,
    message: 'Endpoint tidak ditemukan',
    data: null,
    error: { code: 'NOT_FOUND' },
  });
});

// ─── Global Error Handler ─────────────────────────────────────────────────────
app.use(errorMiddleware);

// ─── Start Server ─────────────────────────────────────────────────────────────
const PORT = parseInt(env.PORT, 10);

httpServer.listen(PORT, () => {
  console.log(`\n🚀 Pinjam Ruang API Server`);
  console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
  console.log(`🌐 HTTP  → http://localhost:${PORT}`);
  console.log(`⚡ WS    → ws://localhost:${PORT}`);
  console.log(`📁 Env   → ${env.NODE_ENV}`);
  console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`);
});

export { app, httpServer, io };
