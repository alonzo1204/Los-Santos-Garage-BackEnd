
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
  async log(input: AuditInput): Promise<void> {
    try {
      await AuditLog.create({
        userId: input.userId ?? null,
        action: input.action,
        entity: input.entity ?? null,
        entityId: input.entityId ?? null,
        metadata: input.metadata ?? null,
        ipAddress: input.ipAddress ?? null,
        userAgent: input.userAgent ?? null,
      });
    } catch (error) {
      logger.error(
        { err: error, action: input.action },
        'Failed to create audit log'
      );
    }
  }
}

export const auditService = new AuditService();
