const express = require('express');
const cors = require('cors');
const helmet = require('helmet');

const authRoutes = require('./src/routes/authRoutes');
const videoRoutes = require('./src/routes/videoRoutes');
const youtubeRoutes = require('./src/routes/youtubeRoutes');
const accessRoutes = require('./src/routes/accessRoutes');
const { errorHandler } = require('./src/middlewares/errorMiddleware');

const app = express();

app.use(helmet());
app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:3000',
    credentials: true,
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'skillflex-api' });
});

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/videos', videoRoutes);
app.use('/api/v1/youtube', youtubeRoutes);
app.use('/api/v1/access', accessRoutes);

app.use(errorHandler);

module.exports = app;
