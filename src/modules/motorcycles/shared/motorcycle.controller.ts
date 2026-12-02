
import { RequestHandler } from 'express';

import { auditService } from '../../audit/audit.service';

import {
  catalogConfig,
  CatalogResource,
} from './motorcycle.config';

import {
  catalogQuerySchema,
  uuidSchema,
} from './motorcycle.schema';

import { motorcycleService } from './motorcycle.service';

export const listCatalog = (
  resource: CatalogResource,
  publicOnly = false
): RequestHandler => {
  return async (req, res) => {

    const query = catalogQuerySchema.parse(req.query);

    const result = await motorcycleService.list(
      resource,
      query,
      publicOnly
    );

    res.status(200).json({
      success: true,
      message: 'Catalog retrieved successfully',
      data: result.items,
      pagination: result.pagination,
    });
  };
};

export const getCatalogById = (
  resource: CatalogResource,
  publicOnly = false
): RequestHandler => {
  return async (req, res) => {

    const id = uuidSchema.parse(req.params.id);

    const result = await motorcycleService.findById(
      resource,
      id,
      publicOnly
    );

    res.status(200).json({
      success: true,
      message: 'Catalog record retrieved successfully',
      data: result,
    });
  };
};

export const createCatalog = (
  resource: CatalogResource
): RequestHandler => {
  return async (req, res) => {

    const result = await motorcycleService.create(
      resource,
      req.body
    );

    await auditService.log({
      userId: req.auth!.userId,
      action: `${catalogConfig[resource].entity}_CREATED`,
      entity: catalogConfig[resource].entity,
      entityId: String(result.get('id')),
      ipAddress: req.ip ?? null,
      userAgent: req.get('user-agent') ?? null,
    });

    res.status(201).json({
      success: true,
      message: 'Catalog record created successfully',
      data: result,
    });
  };
};

export const updateCatalog = (
  resource: CatalogResource
): RequestHandler => {
  return async (req, res) => {

    const id = uuidSchema.parse(req.params.id);

    const result = await motorcycleService.update(
      resource,
      id,
      req.body
    );

    await auditService.log({
      userId: req.auth!.userId,
      action: `${catalogConfig[resource].entity}_UPDATED`,
      entity: catalogConfig[resource].entity,
      entityId: id,
      ipAddress: req.ip ?? null,
      userAgent: req.get('user-agent') ?? null,

      metadata: {
        updatedFields: Object.keys(req.body),
      },
    });

    res.status(200).json({
      success: true,
      message: 'Catalog record updated successfully',
      data: result,
    });
  };
};

export const deactivateCatalog = (
  resource: CatalogResource
): RequestHandler => {
  return async (req, res) => {

    const id = uuidSchema.parse(req.params.id);

    const result = await motorcycleService.deactivate(
      resource,
      id
    );

    await auditService.log({
      userId: req.auth!.userId,
      action: `${catalogConfig[resource].entity}_DEACTIVATED`,
      entity: catalogConfig[resource].entity,
      entityId: id,
      ipAddress: req.ip ?? null,
      userAgent: req.get('user-agent') ?? null,
    });

    res.status(200).json({
      success: true,
      message: 'Catalog record deactivated successfully',
      data: result,
    });
  };
};
