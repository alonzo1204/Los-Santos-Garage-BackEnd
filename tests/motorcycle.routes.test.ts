
import { describe, expect, it } from 'vitest';
import request from 'supertest';

import app from '../src/app';

describe('Motorcycle catalog routes', () => {

  it('should reject unauthenticated admin requests', async () => {
    const response = await request(app)
      .get('/api/v1/admin/motorcycles/brands');

    expect(response.status).toBe(401);
  });

  it('should reject unauthenticated brand creation', async () => {
    const response = await request(app)
      .post('/api/v1/admin/motorcycles/brands')
      .send({
        name: 'Test Brand',
      });

    expect(response.status).toBe(401);
  });

  it('should reject invalid public pagination', async () => {
    const response = await request(app)
      .get('/api/v1/public/motorcycles/brands?limit=1000');

    expect(response.status).toBe(400);
  });

  it('should reject invalid public UUIDs', async () => {
    const response = await request(app)
      .get('/api/v1/public/motorcycles/brands/invalid-id');

    expect(response.status).toBe(400);
  });

  it('should not allow public brand creation', async () => {
    const response = await request(app)
      .post('/api/v1/public/motorcycles/brands')
      .send({
        name: 'Test Brand',
      });

    expect(response.status).toBe(404);
  });

});
