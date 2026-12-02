
import bcrypt from 'bcrypt';
import { Op, Transaction } from 'sequelize';
import { randomBytes } from 'node:crypto';

import { env } from '../../config/env';
import { sequelize } from '../../config/database';

import {
  User,
  Role,
  Permission,
  AuthSession,
} from '../../database/models';

import { AppError } from '../../shared/errors/app-error';
import { auditService } from '../audit/audit.service';

import {
  LoginInput,
  ChangePasswordInput,
} from './auth.schema';

import {
  generateAccessToken,
  generateRefreshToken,
  hashRefreshToken,
  getRefreshTokenExpiration,
} from './utils/token.util';

interface RequestContext {
  ipAddress: string | null;
  userAgent: string | null;
}

const dummyPasswordHash = bcrypt.hash(
  randomBytes(32).toString('hex'),
  env.BCRYPT_ROUNDS
);

class AuthService {
  private async findActiveUser(
    userId: string,
    transaction?: Transaction
  ): Promise<User> {
    const user = await User.findOne({
      where: {
        id: userId,
        isActive: true,
      },

      include: [
        {
          model: Role,
          as: 'role',
          required: true,
          where: { isActive: true },
          include: [
            {
              model: Permission,
              as: 'permissions',
              through: { attributes: [] },
            },
          ],
        },
      ],

      transaction,
    });

    if (!user || !user.role) {
      throw new AppError(
        401,
        'User unavailable',
        'USER_UNAVAILABLE'
      );
    }

    return user;
  }

  private formatUser(user: User) {
    return {
      id: user.id,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,

      role: {
        id: user.role!.id,
        code: user.role!.code,
        name: user.role!.name,
      },

      permissions:
        user.role!.permissions?.map(
          (permission) => permission.code
        ) ?? [],
    };
  }

  async login(
    input: LoginInput,
    context: RequestContext
  ) {
    const candidate = await User.scope('withPassword').findOne({
      where: { email: input.email },
    });

    const hash =
      candidate?.passwordHash ?? await dummyPasswordHash;

    const validPassword = await bcrypt.compare(
      input.password,
      hash
    );

    if (!candidate || !validPassword || !candidate.isActive) {
      await auditService.log({
        userId: candidate?.id ?? null,
        action: 'AUTH_LOGIN_FAILED',
        ...context,
      });

      throw new AppError(
        401,
        'Invalid credentials',
        'INVALID_CREDENTIALS'
      );
    }

    const result = await sequelize.transaction(
      async (transaction) => {
        // Serialize login with password changes.
        const lockedUser = await User.scope(
          'withPassword'
        ).findByPk(candidate.id, {
          transaction,
          lock: transaction.LOCK.UPDATE,
        });

        if (
          !lockedUser ||
          !lockedUser.isActive ||
          lockedUser.passwordHash !== candidate.passwordHash
        ) {
          throw new AppError(
            401,
            'Invalid credentials',
            'INVALID_CREDENTIALS'
          );
        }

        const user = await this.findActiveUser(
          candidate.id,
          transaction
        );

        const refreshToken = generateRefreshToken();

        const session = await AuthSession.create(
          {
            userId: user.id,
            tokenHash: hashRefreshToken(refreshToken),
            expiresAt: getRefreshTokenExpiration(),
            revokedAt: null,
            lastUsedAt: new Date(),
            ...context,
          },
          { transaction }
        );

        await user.update(
          { lastLoginAt: new Date() },
          { transaction }
        );

        return {
          accessToken: generateAccessToken(
            user.id,
            session.id
          ),

          refreshToken,

          expiresIn: env.JWT_EXPIRES_IN,

          user: this.formatUser(user),
        };
      }
    );

    await auditService.log({
      userId: candidate.id,
      action: 'AUTH_LOGIN_SUCCESS',
      ...context,
    });

    return result;
  }

  async refresh(refreshToken: string) {
    return sequelize.transaction(async (transaction) => {
      const session = await AuthSession.findOne({
        where: {
          tokenHash: hashRefreshToken(refreshToken),
          revokedAt: null,
          expiresAt: {
            [Op.gt]: new Date(),
          },
        },

        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (!session) {
        throw new AppError(
          401,
          'Invalid or expired session',
          'INVALID_SESSION'
        );
      }

      const user = await this.findActiveUser(
        session.userId,
        transaction
      );

      // Refresh token rotation
      const newRefreshToken = generateRefreshToken();

      await session.update(
        {
          tokenHash: hashRefreshToken(newRefreshToken),
          lastUsedAt: new Date(),
        },
        { transaction }
      );

      return {
        accessToken: generateAccessToken(
          user.id,
          session.id
        ),

        refreshToken: newRefreshToken,

        refreshExpiresAt: session.expiresAt,

        expiresIn: env.JWT_EXPIRES_IN,

        user: this.formatUser(user),
      };
    });
  }

  async logout(
    refreshToken: string,
    context: RequestContext
  ): Promise<void> {
    const session = await sequelize.transaction(
      async (transaction) => {
        const current = await AuthSession.findOne({
          where: {
            tokenHash: hashRefreshToken(refreshToken),
            revokedAt: null,
          },
          transaction,
          lock: transaction.LOCK.UPDATE,
        });

        if (!current) {
          return null;
        }

        await current.update(
          { revokedAt: new Date() },
          { transaction }
        );

        return current;
      }
    );

    if (session) {
      await auditService.log({
        userId: session.userId,
        action: 'AUTH_LOGOUT',
        ...context,
      });
    }
  }

  async getProfile(userId: string) {
    const user = await this.findActiveUser(userId);

    return this.formatUser(user);
  }

  async changePassword(
    userId: string,
    input: ChangePasswordInput,
    context: RequestContext
  ): Promise<void> {
    const user = await User.scope('withPassword').findByPk(
      userId
    );

    if (!user || !user.isActive) {
      throw new AppError(
        401,
        'User unavailable',
        'USER_UNAVAILABLE'
      );
    }

    const validPassword = await bcrypt.compare(
      input.currentPassword,
      user.passwordHash
    );

    if (!validPassword) {
      throw new AppError(
        400,
        'Current password is incorrect',
        'INVALID_CURRENT_PASSWORD'
      );
    }

    const passwordHash = await bcrypt.hash(
      input.newPassword,
      env.BCRYPT_ROUNDS
    );

    await sequelize.transaction(async (transaction) => {
      const lockedUser = await User.scope(
        'withPassword'
      ).findByPk(userId, {
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (
        !lockedUser ||
        !lockedUser.isActive ||
        lockedUser.passwordHash !== user.passwordHash
      ) {
        throw new AppError(
          409,
          'User credentials have changed',
          'CREDENTIALS_CHANGED'
        );
      }

      await lockedUser.update(
        { passwordHash },
        { transaction }
      );

      await AuthSession.update(
        {
          revokedAt: new Date(),
        },
        {
          where: {
            userId,
            revokedAt: null,
          },
          transaction,
        }
      );
    });

    await auditService.log({
      userId,
      action: 'AUTH_PASSWORD_CHANGED',
      ...context,
    });
  }
}

export const authService = new AuthService();
