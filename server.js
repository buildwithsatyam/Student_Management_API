const express = require('express');
const db = require('./config/db');
const { prepareDatabase, checkDatabase } = require('./config/prepareDatabase');
const authRoutes = require('./routes/authRoutes');
const studentRoutes = require('./routes/studentRoutes');

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '16kb' }));

app.get('/', (req, res) => res.json({ message: 'Student Management API is running' }));
app.get('/health', async (req, res) => {
  res.set('Cache-Control', 'no-store');
  try {
    await checkDatabase();
    res.json({ status: 'ok', database: 'connected' });
  } catch {
    res.status(503).json({ status: 'unavailable' });
  }
});
app.use('/api/auth', authRoutes);
app.use('/api/students', studentRoutes);
app.use((req, res) => res.status(404).json({ message: 'Route not found' }));

// Express 5 sends errors from async handlers here.
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ message: 'Invalid JSON' });
  if (err.status === 400) return res.status(400).json({ message: err.message });
  if (err.status === 413) return res.status(413).json({ message: 'Request body too large' });
  if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: 'Email already exists' });
  console.error('Request failed:', err.code || err.name);
  res.status(500).json({ message: 'Internal server error' });
});

// The integration tests import the same app but listen on a temporary port.
if (require.main === module) {
  const port = Number(process.env.PORT || 5000);
  const hosted = process.env.RAILWAY_ENVIRONMENT_ID || process.env.NODE_ENV === 'production';
  const host = hosted ? '0.0.0.0' : '127.0.0.1';
  prepareDatabase()
    .then(() => {
      const server = app.listen(port, host, () => {
        console.log('MySQL connected. Student Management API listening on port ' + port);
      });
      server.on('error', error => {
        console.error(error.code === 'EADDRINUSE'
          ? 'Port already in use. Stop the earlier server with Ctrl+C or change PORT in .env.'
          : 'Server error: ' + error.code);
        process.exitCode = 1;
        db.end();
      });
    })
    .catch(error => {
      console.error('Database not ready:', error.code, 'Check MySQL and run npm run setup.');
      process.exitCode = 1;
      db.end();
    });
}

module.exports = app;
