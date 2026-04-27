import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import configRouter from './routes/config';
import scanRouter from './routes/scan';
import statisticsRouter from './routes/statistics';
import { ConfigService } from './services/ConfigService';

const app = express();
const configService = new ConfigService();
const systemConfig = configService.loadConfig();
const envPort = process.env.PORT ? Number(process.env.PORT) : undefined;
const PORT =
  envPort && Number.isInteger(envPort) && envPort > 0 ? envPort : (systemConfig.port ?? 8765);

// Middleware
app.use(cors());
app.use(express.json());

// Health check endpoint
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', message: 'Invoice collection system backend is running' });
});

// API Routes
app.use('/api/config', configRouter);
app.use('/api/scan', scanRouter);
app.use('/api/statistics', statisticsRouter);

// Start server - 监听所有网络接口以支持局域网访问
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server is running on port ${PORT}`);
  console.log(`Local: http://localhost:${PORT}`);
  console.log(`Network: http://<your-ip>:${PORT}`);
});

export default app;
