import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import pinoHttp from 'pino-http';

import { env } from './config/env';
import { logger } from './config/logger';

import apiRoutes from './routes';

import { errorMiddleware } from './middlewares/error.middleware';
import { notFoundMiddleware } from './middlewares/not-found.middleware';
import cookieParser from 'cookie-parser';
import { AppError } from './shared/errors/app-error';

const app = express();

// ========================================
// SECURITY
// ========================================

app.disable('x-powered-by');
if (env.TRUST_PROXY_HOPS === '1') app.set('trust proxy', 1);

app.use(helmet());

// ========================================
// LOGGING
// ========================================

app.use(
  pinoHttp({
    logger,
  })
);

// ========================================
// CORS
// ========================================

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || env.CORS_ORIGINS.includes(origin)) {
        callback(null, true);
        return;
      }

      callback(new AppError(403, 'Origin not allowed', 'CORS_NOT_ALLOWED'));
    },

    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],

    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'X-LSG-Client',
    ],

    credentials: true,
  })
);

// ========================================
// RATE LIMITING
// ========================================

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,

  standardHeaders: 'draft-7',
  legacyHeaders: false,

  message: {
    success: false,
    message: 'Too many requests. Try again later.',
    code: 'RATE_LIMIT_EXCEEDED',
  },
});

app.use(env.API_PREFIX, apiLimiter);

// ========================================
// BODY PARSERS
// ========================================

app.use(
  express.json({
    limit: '1mb',
  })
);

app.use(
  express.urlencoded({
    extended: true,
    limit: '1mb',
  })
);

app.use(cookieParser());

// ========================================
// ROUTES
// ========================================

app.get('/', (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'Welcome to Los Santos Garage API',
    version: '1.0.0',
  });
});

app.use(env.API_PREFIX, apiRoutes);

// ========================================
// ERROR HANDLING
// ========================================

app.use(notFoundMiddleware);
app.use(errorMiddleware);

export default app;
