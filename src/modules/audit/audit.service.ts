import { AppError } from '../../shared/errors/app-error';
import type { Transaction } from 'sequelize';

import { AuditLog } from '../../database/models';
import { logger } from '../../config/logger';

interface AuditInput {
  userId?: string | null;
  action: string;
  entity?: string;
  entityId?: string;
  metadata?: Record<string, unknown>;
  ipAddress?: string | null;
  userAgent?: string | null;
}

class AuditService {
  async log(input: AuditInput, transaction?: Transaction): Promise<void> {
    try {
      await AuditLog.create({
        userId: input.userId ?? null,
        action: input.action,
        entity: input.entity ?? null,
        entityId: input.entityId ?? null,
        metadata: input.metadata ?? null,
        ipAddress: input.ipAddress ?? null,
        userAgent: input.userAgent ?? null,
      }, { transaction });
    } catch (error) {
      if (transaction) {
        logger.error({ action: input.action }, 'Transactional audit write failed');
        throw new AppError(500, 'Unable to record administrative action', 'AUDIT_WRITE_FAILED');
      }
      logger.error(
        { err: error, action: input.action },
        'Failed to create audit log'
      );
    }
  }
}

export const auditService = new AuditService();
