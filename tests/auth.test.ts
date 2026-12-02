
import { describe, expect, it } from 'vitest';
import request from 'supertest';

import app from '../src/app';

describe('Authentication API', () => {
  it('should reject unauthenticated profile requests', async () => {
    const response = await request(app)
      .get('/api/v1/auth/me');

    expect(response.status).toBe(401);
    expect(response.body.code).toBe('AUTH_REQUIRED');
  });

  it('should reject invalid JWT tokens', async () => {
    const response = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', 'Bearer invalid-token');

    expect(response.status).toBe(401);

    expect(response.body.code).toBe(
      'INVALID_ACCESS_TOKEN'
    );
  });

  it('should validate login input', async () => {
    const response = await request(app)
      .post('/api/v1/auth/login')
      .set('X-LSG-Client', 'admin')
      .send({
        email: 'invalid-email',
        password: '',
      });

    expect(response.status).toBe(400);

    expect(response.body.code).toBe(
      'VALIDATION_ERROR'
    );
  });

  it('should reject login without required header', async () => {
    const response = await request(app)
      .post('/api/v1/auth/login')
      .send({});

    expect(response.status).toBe(403);
    expect(response.body.code).toBe('CSRF_REJECTED');
  });

  it('should reject refresh without a cookie', async () => {
    const response = await request(app)
      .post('/api/v1/auth/refresh')
      .set('X-LSG-Client', 'admin');

    expect(response.status).toBe(401);

    expect(response.body.code).toBe(
      'REFRESH_TOKEN_REQUIRED'
    );
  });

  it('should reject an untrusted origin', async () => {
    const response = await request(app)
      .post('/api/v1/auth/login')
      .set('Origin', 'https://untrusted.example')
      .set('X-LSG-Client', 'admin')
      .send({});

    expect(response.status).toBe(403);
  });
});
