import bcrypt from 'bcrypt';
import { z } from 'zod';

import { sequelize } from '../config/database';
import { env } from '../config/env';
import { Role, User } from '../database/models';

const schema = z.object({
  firstName: z.string().min(2).max(100),
  lastName: z.string().min(2).max(100),
  email: z.string().email().max(254),
  password: z
    .string()
    .min(12)
    .refine(
      (value) => Buffer.byteLength(value, 'utf8') <= 72,
      'Password exceeds bcrypt byte limit'
    ),
});

const createAdmin = async (): Promise<void> => {
  try {
    const input = schema.parse({
      firstName: process.env.ADMIN_FIRST_NAME,
      lastName: process.env.ADMIN_LAST_NAME,
      email: process.env.ADMIN_EMAIL?.trim().toLowerCase(),
      password: process.env.ADMIN_PASSWORD,
    });

    await sequelize.authenticate();

    const role = await Role.findOne({
      where: {
        code: 'SUPER_ADMIN',
        isActive: true,
      },
    });

    if (!role) {
      throw new Error('SUPER_ADMIN role not found');
    }

    const existingUser = await User.findOne({
      where: {
        email: input.email,
      },
    });

    if (existingUser) {
      throw new Error('User already exists');
    }

    const passwordHash = await bcrypt.hash(input.password, env.BCRYPT_ROUNDS);

    await User.create({
      roleId: role.id,
      firstName: input.firstName,
      lastName: input.lastName,
      email: input.email,
      passwordHash,
      phone: null,
      lastLoginAt: null,
      isActive: true,
    });

    console.log('Super administrator created successfully');
  } catch (error) {
    if (error instanceof z.ZodError) {
      console.error(
        'Invalid administrator configuration:',
        error.issues.map((issue) => ({
          field: issue.path.join('.'),
          message: issue.message,
        }))
      );
    } else {
      console.error(error instanceof Error ? error.message : 'Administrator creation failed');
    }

    process.exitCode = 1;
  } finally {
    await sequelize.close();
  }
};

void createAdmin();
