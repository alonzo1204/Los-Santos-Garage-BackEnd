
import {
  MotorcycleBrand,
  MotorcycleSegment,
  MotorcycleModel,
  MotorcycleGeneration,
  MotorcycleVariant,
} from '../../../database/models';

import {
  brandSchema,
  segmentSchema,
  modelSchema,
  generationSchema,
  variantSchema,
} from './motorcycle.schema';

export const catalogConfig = {
  brands: {
    model: MotorcycleBrand,
    schema: brandSchema,
    entity: 'MOTORCYCLE_BRAND',
  },

  segments: {
    model: MotorcycleSegment,
    schema: segmentSchema,
    entity: 'MOTORCYCLE_SEGMENT',
  },

  models: {
    model: MotorcycleModel,
    schema: modelSchema,
    entity: 'MOTORCYCLE_MODEL',
  },

  generations: {
    model: MotorcycleGeneration,
    schema: generationSchema,
    entity: 'MOTORCYCLE_GENERATION',
  },

  variants: {
    model: MotorcycleVariant,
    schema: variantSchema,
    entity: 'MOTORCYCLE_VARIANT',
  },
} as const;

export type CatalogResource = keyof typeof catalogConfig;

export const catalogResources = [
  'brands',
  'segments',
  'models',
  'generations',
  'variants',
] as const;
