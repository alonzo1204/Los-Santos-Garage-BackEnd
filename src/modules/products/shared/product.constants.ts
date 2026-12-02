
export const PRODUCT_TYPES = [
  'PART',
  'CONSUMABLE',
  'ACCESSORY',
  'TOOL',
] as const;

export const COMPATIBILITY_TYPES = [
  'UNIVERSAL',
  'SPECIFIC',
  'UNVERIFIED',
] as const;

export const PRODUCT_CONDITIONS = [
  'NEW',
  'USED',
  'REFURBISHED',
] as const;

export const UNITS_OF_MEASURE = [
  'UNIT',
  'PAIR',
  'SET',
  'KIT',
  'LITER',
  'METER',
  'KILOGRAM',
] as const;

export const IDENTIFIER_TYPES = [
  'OEM',
  'MPN',
  'EAN',
  'UPC',
  'BARCODE',
  'ALTERNATIVE',
] as const;

export const PRODUCT_CURRENCIES = [
  'PEN',
  'USD',
] as const;

export const LISTING_STATUSES = [
  'DRAFT',
  'PUBLISHED',
  'ARCHIVED',
] as const;

export const PRODUCT_AVAILABILITIES = [
  'IN_STOCK',
  'LOW_STOCK',
  'OUT_OF_STOCK',
  'ON_REQUEST',
  'PREORDER',
] as const;

export const FITMENT_TYPES = [
  'DIRECT',
  'REQUIRES_MODIFICATION',
] as const;

export const VERIFICATION_STATUSES = [
  'PENDING',
  'VERIFIED',
  'REJECTED',
] as const;

// ========================================
// TYPES
// ========================================

export type ProductType =
  typeof PRODUCT_TYPES[number];

export type CompatibilityType =
  typeof COMPATIBILITY_TYPES[number];

export type ProductCondition =
  typeof PRODUCT_CONDITIONS[number];

export type UnitOfMeasure =
  typeof UNITS_OF_MEASURE[number];

export type IdentifierType =
  typeof IDENTIFIER_TYPES[number];

export type ProductCurrency =
  typeof PRODUCT_CURRENCIES[number];

export type ListingStatus =
  typeof LISTING_STATUSES[number];

export type ProductAvailability =
  typeof PRODUCT_AVAILABILITIES[number];

export type FitmentType =
  typeof FITMENT_TYPES[number];

export type VerificationStatus =
  typeof VERIFICATION_STATUSES[number];
