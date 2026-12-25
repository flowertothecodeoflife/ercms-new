require('express-async-errors');

const express = require('express');
const cors    = require('cors');
const { errorHandler, notFound } = require('./middleware/error');

// Only load dotenv in local dev — Vercel injects env vars directly
if (process.env.NODE_ENV !== 'production') {
  require('dotenv').config();
}

const app = express();

// ── CORS ────────────────────────────────────────────────────────────────────
// In production allow any *.vercel.app subdomain plus whatever is in FRONTEND_URL.
// This handles Vercel preview deployments and the main frontend domain.
const allowedOrigins = (process.env.FRONTEND_URL || '')
  .split(',')
  .map(s => s.trim())
  .filter(Boolean);

function isAllowedOrigin(origin) {
  if (!origin) return true;                                     // Postman / mobile / server-to-server
  if (allowedOrigins.includes(origin)) return true;            // exact match from FRONTEND_URL
  if (/^https:\/\/[a-z0-9-]+\.vercel\.app$/.test(origin)) return true;  // any *.vercel.app preview
  if (origin === 'http://localhost:5173') return true;          // local dev
  if (origin === 'http://localhost:4000') return true;
  return false;
}

app.use(cors({
  origin: (origin, cb) => {
    if (isAllowedOrigin(origin)) return cb(null, true);
    cb(new Error(`CORS: origin ${origin} not allowed`));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// ── Body parsing ─────────────────────────────────────────────────────────────
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ── Static media ─────────────────────────────────────────────────────────────
app.use('/media', express.static('media'));

// ── Health check ─────────────────────────────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', version: '1.0' });
});

app.get('/', (req, res) => {
  res.json({ message: 'ERCMS Express API. Use /api/* endpoints.' });
});

// ── Routes ───────────────────────────────────────────────────────────────────
app.use('/api/auth',          require('./routes/auth'));
app.use('/api/equbs',         require('./routes/equbs'));
app.use('/api/memberships',   require('./routes/memberships'));
app.use('/api/contributions', require('./routes/contributions'));
app.use('/api/rotations',     require('./routes/rotations'));
app.use('/api/payouts',       require('./routes/payouts'));
app.use('/api/meetings',      require('./routes/meetings'));
app.use('/api/withdrawals',   require('./routes/withdrawals'));
app.use('/api/notifications', require('./routes/notifications'));
app.use('/api/reports',       require('./routes/reports'));
app.use('/api/audit-log',     require('./routes/auditLog'));
app.use('/api/payments',      require('./routes/payments'));

// ── Error handlers ───────────────────────────────────────────────────────────
app.use(notFound);
app.use(errorHandler);

// ── Start ────────────────────────────────────────────────────────────────────
// Only bind a port when run directly (node src/index.js / npm start).
// Under Jest the app is imported for supertest and must NOT hold the port
// or the event loop alive.
if (require.main === module) {
  const PORT = process.env.PORT || 4000;
  app.listen(PORT, () => {
    console.log(`ERCMS API running on port ${PORT}`);
  });
}

module.exports = app;
