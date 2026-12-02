
import { z } from 'zod';

export const uuidSchema = z.string().uuid();

export const activeSchema = z.boolean();

export const sortOrderSchema = z
    .number()
    .int()
    .min(0)
    .max(2147483647);

export const nullableTextSchema = (
    maxLength: number
) =>
    z.string()
        .trim()
        .max(maxLength)
        .nullable();

export const httpUrlSchema = z
    .string()
    .url()
    .max(2048)
    .refine(
        (value) => /^https?:\/\//i.test(value),
        'Only HTTP and HTTPS URLs are allowed'
    );

export const moneySchema = z
    .string()
    .trim()
    .regex(
        /^\d{1,10}(\.\d{1,2})?$/,
        'Invalid monetary amount'
    )
    .refine(
        (value) => Number(value) > 0,
        'Amount must be greater than zero'
    );

export const dimensionSchema = z
    .string()
    .trim()
    .regex(
        /^\d{1,9}(\.\d{1,3})?$/,
        'Invalid decimal value'
    )
    .refine(
        (value) => Number(value) > 0,
        'Value must be greater than zero'
    );

export const yearSchema = z
    .number()
    .int()
    .min(1885)
    .max(2100);

export const nonEmptyUpdate = (
    data: object
): boolean => Object.keys(data).length > 0;
