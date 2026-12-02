import { Request, Response } from 'express';
import { sequelize } from '../../config/database';
import { env } from '../../config/env';

export const getHealth = async (_req: Request, res: Response): Promise<void> => {
  res.status(200).json({
    success: true,
    message: 'Los Santos Garage API is running',

    data: {
      service: env.APP_NAME,
      version: '1.0.0',
      status: 'UP',
      timestamp: new Date().toISOString(),
    },
  });
};

export const getReadiness = async (_req: Request, res: Response): Promise<void> => {
  try {
    await sequelize.authenticate();

    res.status(200).json({
      success: true,
      message: 'Service is ready',

      data: {
        status: 'UP',
        database: 'CONNECTED',
      },
    });
  } catch {
    res.status(503).json({
      success: false,
      message: 'Service unavailable',

      data: {
        status: 'DOWN',
        database: 'DISCONNECTED',
      },
    });
  }
};
