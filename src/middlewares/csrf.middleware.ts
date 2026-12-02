
import { RequestHandler } from 'express';

import { env } from '../config/env';
import { AppError } from '../shared/errors/app-error';

export const protectAuthRequests: RequestHandler = (
  req,
  _res,
  next
) => {
  const origin = req.get('origin');

  if (req.get('sec-fetch-site') === 'cross-site') {
    next(
      new AppError(
        403,
        'Cross-site request rejected',
        'CSRF_REJECTED'
      )
    );

    return;
  }

  if (origin && !env.CORS_ORIGINS.includes(origin)) {
    next(
      new AppError(
        403,
        'Invalid request origin',
        'CSRF_REJECTED'
      )
    );

    return;
  }

  if (req.get('x-lsg-client') !== 'admin') {
    next(
      new AppError(
        403,
        'Invalid authentication request',
        'CSRF_REJECTED'
      )
    );

    return;
  }

  next();
};
