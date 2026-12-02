
import { RequestHandler } from 'express';

import { AppError } from '../shared/errors/app-error';

import {
  PermissionCode,
} from '../shared/constants/permissions';

export const requirePermissions = (
  ...requiredPermissions: PermissionCode[]
): RequestHandler => {
  return (req, _res, next) => {
    if (!req.auth) {
      next(
        new AppError(
          401,
          'Authentication required',
          'AUTH_REQUIRED'
        )
      );

      return;
    }

    const allowed = requiredPermissions.every(
      (permission) =>
        req.auth!.permissions.includes(permission)
    );

    if (!allowed) {
      next(
        new AppError(
          403,
          'Insufficient permissions',
          'FORBIDDEN'
        )
      );

      return;
    }

    next();
  };
};
