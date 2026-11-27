const express = require('express');
const cors = require('cors');
const compression = require('compression');
const helmet = require('helmet');
require('dotenv').config();

const connectDB = require('./config/db');

const app = express();

// --- Security & compression ---
app.use(helmet());
app.use(cors());
app.use(compression());

// --- Body parsing ---
app.use(express.json({ limit: '1mb' }));

// --- Dev request-timing middleware ---
if (process.env.NODE_ENV !== 'production') {
  app.use((req, res, next) => {
    const start = Date.now();
    res.on('finish', () => {
      const ms = Date.now() - start;
      console.log(`${req.method} ${req.originalUrl} - ${res.statusCode} - ${ms}ms`);
    });
    next();
  });
}

// --- Routes ---
app.use('/api/auth', require('./routes/auth'));
app.use('/api/users', require('./routes/users'));
app.use('/api/appointments', require('./routes/appointments'));
app.use('/api/sessions', require('./routes/sessions'));
app.use('/api/medical-records', require('./routes/medicalRecords'));

// --- Health check ---
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// --- Start server after DB connects ---
const PORT = process.env.PORT || 5000;

connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
});
