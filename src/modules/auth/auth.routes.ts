
import { Router } from 'express';
import rateLimit from 'express-rate-limit';

import { authenticate } from '../../middlewares/auth.middleware';

import {
  protectAuthRequests,
} from '../../middlewares/csrf.middleware';

import {
  login,
  refresh,
  logout,
  me,
  changePassword,
} from './auth.controller';

const router = Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,

  standardHeaders: 'draft-7',
  legacyHeaders: false,

  skipSuccessfulRequests: true,

  message: {
    success: false,
    message: 'Too many login attempts',
    code: 'LOGIN_RATE_LIMIT',
  },
});

const refreshLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 30,

  standardHeaders: 'draft-7',
  legacyHeaders: false,

  message: {
    success: false,
    message: 'Too many refresh attempts',
    code: 'REFRESH_RATE_LIMIT',
  },
});

router.use((_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  next();
});

router.post(
  '/login',
  protectAuthRequests,
  loginLimiter,
  login
);

router.post(
  '/refresh',
  protectAuthRequests,
  refreshLimiter,
  refresh
);

router.post(
  '/logout',
  protectAuthRequests,
  logout
);

router.get(
  '/me',
  authenticate,
  me
);

router.patch(
  '/change-password',
  protectAuthRequests,
  authenticate,
  loginLimiter,
  changePassword
);

export default router;
