
import { describe, expect, it } from 'vitest';

import {
  brandSchema,
  variantSchema,
  catalogQuerySchema,
} from '../src/modules/motorcycles/shared/motorcycle.schema';

import {
  generateSlug,
} from '../src/shared/utils/slug.util';

import { randomUUID } from 'node:crypto';

describe('Motorcycle catalog validation', () => {

  it('should generate a normalized slug', () => {
    expect(
      generateSlug('Ninja ZX-6R SE')
    ).toBe('ninja-zx-6r-se');
  });

  it('should validate a motorcycle brand', () => {
    const result = brandSchema.safeParse({
      name: 'Kawasaki',
      countryCode: 'JP',
    });

    expect(result.success).toBe(true);
  });

  it('should reject an empty brand name', () => {
    const result = brandSchema.safeParse({
      name: '',
    });

    expect(result.success).toBe(false);
  });

  it('should reject invalid country codes', () => {
    const result = brandSchema.safeParse({
      name: 'Kawasaki',
      countryCode: 'JPN',
    });

    expect(result.success).toBe(false);
  });

  it('should support electric motorcycles', () => {
    const result = variantSchema.safeParse({
      generationId: randomUUID(),
      name: 'Electric Standard',
      fuelType: 'ELECTRIC',
      displacementCc: null,
      cylinderCount: null,
      yearFrom: 2025,
    });

    expect(result.success).toBe(true);
  });

  it('should reject negative displacement', () => {
    const result = variantSchema.safeParse({
      generationId: randomUUID(),
      name: 'Invalid variant',
      displacementCc: -100,
      yearFrom: 2025,
    });

    expect(result.success).toBe(false);
  });

  it('should provide pagination defaults', () => {
    const result = catalogQuerySchema.parse({});

    expect(result.page).toBe(1);
    expect(result.limit).toBe(20);
  });

  it('should reject excessive page limits', () => {
    const result = catalogQuerySchema.safeParse({
      limit: '1000',
    });

    expect(result.success).toBe(false);
  });

  it('should reject inverted displacement ranges', () => {
    const result = catalogQuerySchema.safeParse({
      minCc: '1000',
      maxCc: '600',
    });

    expect(result.success).toBe(false);
  });

});
