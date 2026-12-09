import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import pinoHttp from 'pino-http';
import swaggerUi from 'swagger-ui-express';
import { env } from './config/env';
import { logger } from './config/logger';
import { swaggerSpec } from './config/swagger';
import { errorHandler } from './middleware/errorHandler';
import authRoutes from './routes/auth.routes';
import adminRoutes from './routes/admin.routes';
import overviewRoutes from './routes/overview.routes';
import hrmsRoutes from './routes/hrms.routes';
import projectsRoutes from './routes/projects.routes';
import financeRoutes from './routes/finance.routes';
import crmRoutes from './routes/crm.routes';
import aiRoutes from './routes/ai.routes';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: [env.frontendUrl, 'http://localhost:5173', 'http://localhost:8080'],
      credentials: true,
    })
  );
  app.use(express.json({ limit: '2mb' }));
  app.use(cookieParser());

  if (env.nodeEnv !== 'test') {
    app.use(pinoHttp({ logger }));
    app.use(
      '/api/',
      rateLimit({
        windowMs: 15 * 60 * 1000,
        max: 600,
        standardHeaders: true,
        legacyHeaders: false,
      })
    );
  }

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', service: 'nexora-ai-backend', timestamp: new Date().toISOString() });
  });

  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

  app.use('/api/v1/auth', authRoutes);
  app.use('/api/v1/admin', adminRoutes);
  app.use('/api/v1/overview', overviewRoutes);
  app.use('/api/v1/hrms', hrmsRoutes);
  app.use('/api/v1/projects', projectsRoutes);
  app.use('/api/v1/finance', financeRoutes);
  app.use('/api/v1/crm', crmRoutes);
  app.use('/api/v1/ai', aiRoutes);

  app.use((_req, res) => {
    res.status(404).json({ success: false, message: 'Endpoint not found' });
  });

  app.use(errorHandler);
  return app;
}
