
import jwt from 'jsonwebtoken';
import { randomBytes, createHash } from 'node:crypto';
import { z } from 'zod';

import { env } from '../../../config/env';
import { AppError } from '../../../shared/errors/app-error';

const accessPayloadSchema = z.object({
  sub: z.string().uuid(),
  sid: z.string().uuid(),
  type: z.literal('access'),
  exp: z.number(),
});

export type AccessTokenPayload =
  z.infer<typeof accessPayloadSchema>;

export const generateAccessToken = (
  userId: string,
  sessionId: string
): string => {
  return jwt.sign(
    {
      sid: sessionId,
      type: 'access',
    },
    env.JWT_SECRET,
    {
      algorithm: 'HS256',
      subject: userId,
      issuer: env.JWT_ISSUER,
      audience: env.JWT_AUDIENCE,
      expiresIn: env.JWT_EXPIRES_IN,
    }
  );
};

export const verifyAccessToken = (
  token: string
): AccessTokenPayload => {
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET, {
      algorithms: ['HS256'],
      issuer: env.JWT_ISSUER,
      audience: env.JWT_AUDIENCE,
    });

    return accessPayloadSchema.parse(decoded);
  } catch {
    throw new AppError(
      401,
      'Invalid or expired access token',
      'INVALID_ACCESS_TOKEN'
    );
  }
};

export const generateRefreshToken = (): string => {
  return randomBytes(48).toString('hex');
};

export const hashRefreshToken = (token: string): string => {
  return createHash('sha256')
    .update(token)
    .digest('hex');
};

export const getRefreshTokenExpiration = (): Date => {
  return new Date(
    Date.now() +
      env.REFRESH_TOKEN_EXPIRES_DAYS * 24 * 60 * 60 * 1000
  );
};
