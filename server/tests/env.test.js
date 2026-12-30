import { describe, expect, it } from 'vitest';
import { buildDatabaseUrl } from '../src/config/env.js';

const base = {
  DATABASE_USERNAME: 'owner',
  DATABASE_PASSWORD: 'p@ss:w/o#r?d %1',
  DATABASE_HOST: 'localhost',
  DATABASE_PORT: '5432',
  DATABASE_NAME: 'marginLens',
};

describe('buildDatabaseUrl', () => {
  it('round-trips special characters in the password', () => {
    const url = new URL(buildDatabaseUrl(base));
    expect(decodeURIComponent(url.password)).toBe(base.DATABASE_PASSWORD);
    expect(url.hostname).toBe('localhost');
    expect(url.port).toBe('5432');
    expect(url.pathname).toBe('/marginLens');
  });

  it('names missing settings without revealing the password', () => {
    let message = '';
    try {
      buildDatabaseUrl({ ...base, DATABASE_HOST: ' ', DATABASE_NAME: undefined });
    } catch (error) {
      message = error.message;
    }
    expect(message).toContain('DATABASE_HOST');
    expect(message).toContain('DATABASE_NAME');
    expect(message).not.toContain(base.DATABASE_PASSWORD);
  });
});
