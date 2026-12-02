
import { describe, expect, it } from 'vitest';
import request from 'supertest';

import app from '../src/app';

describe('Health API', () => {
  it('should return API health status', async () => {
    const response = await request(app)
      .get('/api/v1/health');

    expect(response.status).toBe(200);

    expect(response.body.success).toBe(true);

    expect(response.body.data.status).toBe('UP');
  });

  it('should return 404 for unknown routes', async () => {
    const response = await request(app)
      .get('/api/v1/unknown');

    expect(response.status).toBe(404);

    expect(response.body.code).toBe('ROUTE_NOT_FOUND');
  });
});
