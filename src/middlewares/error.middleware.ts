import { ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';
import { AppError } from '../shared/errors/app-error';
import { logger } from '../config/logger';

import {
  UniqueConstraintError,
  ForeignKeyConstraintError,
  ValidationError,
  DatabaseError,
} from 'sequelize';

export const errorMiddleware: ErrorRequestHandler = (error, req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }

  if (error?.type === 'entity.too.large') {
    res.status(413).json({
      success: false,
      message: 'Request body too large',
      code: 'PAYLOAD_TOO_LARGE',
    });
    return;
  }

  if (error instanceof ZodError) {
    res.status(400).json({
      success: false,
      message: 'Validation error',
      code: 'VALIDATION_ERROR',
      errors: error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      })),
    });

    return;
  }

  if (error instanceof AppError) {
    res.status(error.statusCode).json({
      success: false,
      message: error.message,
      code: error.code,
    });

    return;
  }

  if (error instanceof SyntaxError && 'type' in error && error.type === 'entity.parse.failed') {
    res.status(400).json({
      success: false,
      message: 'Invalid JSON body',
      code: 'INVALID_JSON',
    });

    return;
  }


  if (error instanceof UniqueConstraintError) {
    res.status(409).json({
      success: false,
      message: 'A record with these values already exists',
      code: 'DUPLICATE_RECORD',
    });

    return;
  }

  if (error instanceof ForeignKeyConstraintError) {
    res.status(409).json({
      success: false,
      message: 'Operation conflicts with related records',
      code: 'FOREIGN_KEY_CONFLICT',
    });

    return;
  }

  if (error instanceof ValidationError) {
    res.status(400).json({
      success: false,
      message: 'Database validation failed',
      code: 'DATABASE_VALIDATION_ERROR',
    });

    return;
  }

  if (error instanceof DatabaseError) {
    const parent = error.parent as Error & {
      code?: string;
    };

    if (parent.code === '40001' || parent.code === '40P01') {
      res.status(409).json({
        success: false,
        message: 'Concurrent modification. Retry the operation.',
        code: 'CONCURRENT_MODIFICATION',
      });
      return;
    }

    if (parent.code === '23514') {
      res.status(400).json({
        success: false,
        message: 'Data violates a database constraint',
        code: 'CHECK_CONSTRAINT_ERROR',
      });

      return;
    }
  }


  logger.error(
    {
      // Database errors can carry SQL, bind values and nested driver credentials.
      failure: error instanceof DatabaseError ? 'database' : 'application',
      requestId: req.id,
      method: req.method,
      path: req.path,
    },
    'Unhandled application error'
  );

  res.status(500).json({
    success: false,
    message: 'Internal server error',
    code: 'INTERNAL_SERVER_ERROR',
  });
};
