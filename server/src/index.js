import 'dotenv/config';
import { createApp } from './app.js';
import { connectDB } from './config/db.js';
import { startAutopilotWorker } from './workers/autopilotWorker.js';

const PORT = Number(process.env.PORT) || 5001;

async function start() {
  await connectDB();
  const app = createApp();
  app.listen(PORT, () => {
    console.log(`AlgoRecall API listening on http://localhost:${PORT}`);
    startAutopilotWorker();
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
