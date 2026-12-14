require('dotenv').config();
const app = require('./app');
const connectDB = require('./src/config/db');
const { startYouTubeSyncCron } = require('./src/utils/youtubeCron');

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  await connectDB();
  startYouTubeSyncCron();

  app.listen(PORT, () => {
    console.log(`SkillFlex API Server running on port ${PORT}`);
  });
};

startServer();
