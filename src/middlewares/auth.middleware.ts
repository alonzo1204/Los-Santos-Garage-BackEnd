
import { RequestHandler } from 'express';
import { Op } from 'sequelize';

import {
  User,
  Role,
  Permission,
  AuthSession,
} from '../database/models';

import { AppError } from '../shared/errors/app-error';

import {
  verifyAccessToken,
} from '../modules/auth/utils/token.util';

export const authenticate: RequestHandler = async (
  req,
  _res,
  next
) => {
  try {
    const authorization = req.headers.authorization;

    const match = authorization?.match(
      /^Bearer ([^\s]+)$/i
    );

    if (!match) {
      throw new AppError(
        401,
        'Authentication required',
        'AUTH_REQUIRED'
      );
    }

    const payload = verifyAccessToken(match[1]);

    const session = await AuthSession.findOne({
      where: {
        id: payload.sid,
        userId: payload.sub,
        revokedAt: null,
        expiresAt: {
          [Op.gt]: new Date(),
        },
      },
    });

    if (!session) {
      throw new AppError(
        401,
        'Session expired or revoked',
        'SESSION_REVOKED'
      );
    }

    const user = await User.findOne({
      where: {
        id: payload.sub,
        isActive: true,
      },

      include: [
        {
          model: Role,
          as: 'role',
          required: true,
          where: {
            isActive: true,
          },

          include: [
            {
              model: Permission,
              as: 'permissions',
              through: {
                attributes: [],
              },
            },
          ],
        },
      ],
    });

    if (!user || !user.role) {
      throw new AppError(
        401,
        'User unavailable',
        'USER_UNAVAILABLE'
      );
    }

    req.auth = {
      userId: user.id,
      sessionId: session.id,
      roleId: user.role.id,
      roleCode: user.role.code,

      permissions:
        user.role.permissions?.map(
          (permission) => permission.code
        ) ?? [],
    };

    next();
  } catch (error) {
    next(error);
  }
};
