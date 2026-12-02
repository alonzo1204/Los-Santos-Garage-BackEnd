
import {
  Request,
  Response,
  CookieOptions,
} from 'express';

import { env } from '../../config/env';
import { AppError } from '../../shared/errors/app-error';

import { authService } from './auth.service';

import {
  loginSchema,
  changePasswordSchema,
} from './auth.schema';

const cookieOptions: CookieOptions = {
  httpOnly: true,
  secure: env.AUTH_COOKIE_SECURE,
  sameSite: env.AUTH_COOKIE_SAME_SITE,
  path: `${env.API_PREFIX}/auth`,
};

const getContext = (req: Request) => ({
  ipAddress: req.ip ?? null,
  userAgent: req.get('user-agent') ?? null,
});

const setRefreshCookie = (
  res: Response,
  token: string,
  maxAge: number
): void => {
  res.cookie(env.AUTH_COOKIE_NAME, token, {
    ...cookieOptions,
    maxAge,
  });
};

const clearRefreshCookie = (res: Response): void => {
  res.clearCookie(env.AUTH_COOKIE_NAME, cookieOptions);
};

const getRefreshToken = (req: Request): string | null => {
  const token: unknown =
    req.cookies?.[env.AUTH_COOKIE_NAME];

  return typeof token === 'string' &&
    /^[a-f0-9]{96}$/.test(token)
    ? token
    : null;
};

export const login = async (
  req: Request,
  res: Response
): Promise<void> => {
  const input = loginSchema.parse(req.body);

  const result = await authService.login(
    input,
    getContext(req)
  );

  setRefreshCookie(
    res,
    result.refreshToken,
    env.REFRESH_TOKEN_EXPIRES_DAYS * 86400000
  );

  res.status(200).json({
    success: true,
    message: 'Login successful',

    data: {
      accessToken: result.accessToken,
      expiresIn: result.expiresIn,
      tokenType: 'Bearer',
      user: result.user,
    },
  });
};

export const refresh = async (
  req: Request,
  res: Response
): Promise<void> => {
  const token = getRefreshToken(req);

  if (!token) {
    throw new AppError(
      401,
      'Refresh token required',
      'REFRESH_TOKEN_REQUIRED'
    );
  }

  const result = await authService.refresh(token);

  setRefreshCookie(
    res,
    result.refreshToken,
    Math.max(
      0,
      result.refreshExpiresAt.getTime() - Date.now()
    )
  );

  res.status(200).json({
    success: true,
    message: 'Session refreshed',

    data: {
      accessToken: result.accessToken,
      expiresIn: result.expiresIn,
      tokenType: 'Bearer',
      user: result.user,
    },
  });
};

export const logout = async (
  req: Request,
  res: Response
): Promise<void> => {
  const token = getRefreshToken(req);

  if (token) {
    await authService.logout(token, getContext(req));
  }

  clearRefreshCookie(res);

  res.status(200).json({
    success: true,
    message: 'Logout successful',
  });
};

export const me = async (
  req: Request,
  res: Response
): Promise<void> => {
  const user = await authService.getProfile(
    req.auth!.userId
  );

  res.status(200).json({
    success: true,
    message: 'Profile retrieved successfully',
    data: user,
  });
};

export const changePassword = async (
  req: Request,
  res: Response
): Promise<void> => {
  const input = changePasswordSchema.parse(req.body);

  await authService.changePassword(
    req.auth!.userId,
    input,
    getContext(req)
  );

  clearRefreshCookie(res);

  res.status(200).json({
    success: true,
    message: 'Password changed. Please login again.',
  });
};
