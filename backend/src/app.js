// FILE: backend/src/app.js
const express        = require('express');
const cors           = require('cors');
require('dotenv').config();

const authRoutes        = require('./routes/auth.routes');
const equipmentRoutes   = require('./routes/equipment.routes');
const maintenanceRoutes = require('./routes/maintenance.routes');
const errorMiddleware   = require('./middleware/error.middleware');

const app = express();

// ─── Global middleware ───
app.use(cors({
  origin: '*',
  methods: ['GET','POST','PUT','DELETE','OPTIONS'],
  allowedHeaders: ['Content-Type','Authorization'],
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ─── Serve frontend static files ───
const path = require('path');
app.use(express.static(path.join(__dirname, '../../frontend')));

// ─── Root redirect to login ───
app.get('/', (_req, res) => {
  res.redirect('/login.html');
});

// ─── API Routes ───
app.use('/api/auth',        authRoutes);
app.use('/api/equipment',   equipmentRoutes);
app.use('/api/maintenance', maintenanceRoutes);

// ─── Health check ───
app.get('/api/health', (_req, res) => res.json({ status: 'ok', project: 'IFIS MVP' }));

// ─── 404 for unknown API routes ───
app.use('/api', (_req, res) => res.status(404).json({ message: 'Route not found' }));

// ─── Centralized error handler ───
app.use(errorMiddleware);

module.exports = app;
