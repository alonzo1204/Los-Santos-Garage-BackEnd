
import app from './app';

import { env } from './config/env';
import { sequelize } from './config/database';
import { logger } from './config/logger';

import { initializeModels } from './database/models';

// ========================================
// MODEL VALIDATION
// ========================================

const validateModels = (): void => {
  const requiredModels = [
    'ProductBrand',
    'Category',
    'Product',
    'ProductIdentifier',
    'ProductListing',
    'ProductImage',
    'ProductCompatibility',
    'ProductAttribute',
  ];

  for (const modelName of requiredModels) {
    if (!sequelize.isDefined(modelName)) {
      throw new Error(
        `Required model not initialized: ${modelName}`
      );
    }
  }

  logger.info(
    {
      models: Object.keys(sequelize.models),
      total: Object.keys(sequelize.models).length,
    },
    'Sequelize models initialized successfully'
  );
};

// ========================================
// APPLICATION BOOTSTRAP
// ========================================

const bootstrap = async (): Promise<void> => {
  try {

    // ========================================
    // INITIALIZE DATABASE MODELS
    // ========================================

    initializeModels(sequelize);

    validateModels();

    // ========================================
    // DATABASE CONNECTION
    // ========================================

    await sequelize.authenticate();

    logger.info('PostgreSQL connected successfully');

    // ========================================
    // HTTP SERVER
    // ========================================

    const server = app.listen(
      env.PORT,
      '0.0.0.0',
      () => {
        logger.info(
          {
            port: env.PORT,
            environment: env.NODE_ENV,
          },
          'LOS SANTOS GARAGE API started'
        );

        logger.info(
          `Health: http://localhost:${env.PORT}${env.API_PREFIX}/health`
        );
      }
    );

    // ========================================
    // SERVER ERROR HANDLING
    // ========================================

    server.on('error', (error) => {
      logger.fatal(
        { err: error },
        'HTTP server error'
      );

      process.exit(1);
    });

    // ========================================
    // GRACEFUL SHUTDOWN
    // ========================================

    let shuttingDown = false;

    const shutdown = (signal: string): void => {
      if (shuttingDown) {
        return;
      }

      shuttingDown = true;

      logger.info(
        { signal },
        'Shutting down server'
      );

      const timeout = setTimeout(() => {
        logger.error('Shutdown timeout exceeded');
        process.exit(1);
      }, 10000);

      timeout.unref();

      server.close(async (error) => {
        try {
          if (error) {
            throw error;
          }

          await sequelize.close();

          clearTimeout(timeout);

          logger.info('Database connection closed');

          process.exit(0);

        } catch (shutdownError) {
          logger.error(
            { err: shutdownError },
            'Shutdown error'
          );

          process.exit(1);
        }
      });
    };

    process.on(
      'SIGINT',
      () => shutdown('SIGINT')
    );

    process.on(
      'SIGTERM',
      () => shutdown('SIGTERM')
    );

  } catch (error) {
    logger.fatal(
      { err: error },
      'Failed to start application'
    );

    process.exit(1);
  }
};

void bootstrap();
