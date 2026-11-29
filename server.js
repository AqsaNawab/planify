const path = require('path');
require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const db = require('./db');
const tasks = require('./routes/tasks');

const app = express();
const PORT = process.env.PORT || 3000;

app.disable('x-powered-by');
app.use(helmet());
app.use(express.json({ limit: '10kb' }));

app.use('/api', rateLimit({ windowMs: 60 * 1000, limit: 120, standardHeaders: true, legacyHeaders: false }));
app.use('/api/tasks', tasks);
app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));

app.use(express.static(path.join(__dirname, 'public')));

app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON' });
  if (err.type === 'entity.too.large') return res.status(413).json({ error: 'Request too large' });
  console.error(err);
  res.status(500).json({ error: 'Something went wrong' });
});

async function start() {
  try {
    await db.init();
  } catch (err) {
    console.error('Could not connect to MySQL:', err.code || err.message);
    console.error('Start MySQL in the XAMPP Control Panel and check the settings in your .env file.');
    process.exit(1);
  }
  app.listen(PORT, () => console.log(`Planify running at http://localhost:${PORT}`));
}

if (require.main === module) start();

module.exports = app;