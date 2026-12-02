
import { describe, expect, it } from 'vitest';
import { randomUUID } from 'node:crypto';

import {
  generateAccessToken,
  verifyAccessToken,
  generateRefreshToken,
  hashRefreshToken,
} from '../src/modules/auth/utils/token.util';

describe('Authentication tokens', () => {
  it('should generate and verify an access token', () => {
    const userId = randomUUID();
    const sessionId = randomUUID();

    const token = generateAccessToken(
      userId,
      sessionId
    );

    const payload = verifyAccessToken(token);

    expect(payload.sub).toBe(userId);
    expect(payload.sid).toBe(sessionId);
    expect(payload.type).toBe('access');
  });

  it('should reject an invalid access token', () => {
    expect(() => {
      verifyAccessToken('invalid-token');
    }).toThrow();
  });

  it('should generate unique refresh tokens', () => {
    const first = generateRefreshToken();
    const second = generateRefreshToken();

    expect(first).not.toBe(second);
    expect(first).toHaveLength(96);
  });

  it('should hash refresh tokens consistently', () => {
    const token = generateRefreshToken();

    expect(hashRefreshToken(token)).toHaveLength(64);

    expect(hashRefreshToken(token)).toBe(
      hashRefreshToken(token)
    );

    expect(hashRefreshToken(token)).not.toBe(token);
  });
});
