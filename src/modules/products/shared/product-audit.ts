import type { Transaction } from 'sequelize';
import { auditService } from '../../audit/audit.service';
import type { Request } from 'express';
import { AppError } from '../../../shared/errors/app-error';

export interface ProductActor {
    userId: string;
    ipAddress: string | null;
    userAgent: string | null;
}

export function productActor(req: Request): ProductActor {
    if (!req.auth) {
        throw new AppError(401, 'Authentication required', 'AUTH_REQUIRED');
    }
    return {
        userId: req.auth.userId,
        ipAddress: req.ip ?? null,
        userAgent: req.get('user-agent') ?? null,
    };
}

export async function auditReference(
    actor: ProductActor,
    transaction: Transaction,
    entity: 'PRODUCT_BRAND' | 'CATEGORY',
    record: { id: string; isActive: boolean },
    edit?: { previous: boolean; fields: string[] }
): Promise<void> {
    const fields = edit?.fields.filter(field => field !== 'isActive') ?? [];
    const changed = edit && edit.previous !== record.isActive;
    if (edit && !changed && !fields.length) return;

    const action = !edit ? 'CREATED' : !changed ? 'UPDATED'
        : record.isActive ? 'ACTIVATED' : 'DEACTIVATED';
    await auditService.log({
        ...actor,
        entity,
        entityId: record.id,
        action: entity + '_' + action,
        metadata: { fields, previous: edit?.previous, isActive: record.isActive },
    }, transaction);
}
