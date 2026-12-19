
import { Router } from 'express';

// ========================================
// INFRASTRUCTURE
// ========================================

import healthRoutes
    from '../modules/health/health.routes';

// ========================================
// AUTHENTICATION
// ========================================

import authRoutes
    from '../modules/auth/auth.routes';

// ========================================
// MOTORCYCLE CATALOG
// ========================================

import motorcycleAdminRoutes
    from '../modules/motorcycles/motorcycle.admin.routes';

import motorcyclePublicRoutes
    from '../modules/motorcycles/motorcycle.public.routes';

// ========================================
// PRODUCT MANAGEMENT
// ========================================

import productAdminRoutes
    from '../modules/products/product.admin.routes';

import publicProducts from '../modules/products/public/public-product.routes';
import { mediaRouter } from '../modules/products/images/media.routes';

const router = Router();

// ========================================
// INFRASTRUCTURE
// ========================================

router.use('/health', healthRoutes);

// ========================================
// AUTHENTICATION
// ========================================

router.use('/auth', authRoutes);

// ========================================
// PUBLIC API
// ========================================

router.use('/public/products', publicProducts);
router.use('/public', mediaRouter);
router.use(
    '/public/motorcycles',
    motorcyclePublicRoutes
);

// ========================================
// ADMIN API - MOTORCYCLES
// ========================================

router.use(
    '/admin/motorcycles',
    motorcycleAdminRoutes
);

// ========================================
// ADMIN API - PRODUCTS
// ========================================

router.use(
    '/admin/products',
    productAdminRoutes
);

export default router;
