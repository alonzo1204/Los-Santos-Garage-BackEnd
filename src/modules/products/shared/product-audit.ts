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
