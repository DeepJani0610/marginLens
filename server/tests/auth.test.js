import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { loadEnv } from '../src/config/env.js';
import { app, cleanUp, newOwner, prisma, registerOwner } from './helpers.js';

afterAll(cleanUp);

const me = (token) => request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);
const login = (body) => request(app).post('/api/auth/login').send(body);

describe('registration', () => {
  it('creates a business owner and never returns the password', async () => {
    const { owner, res, user } = await registerOwner();
    expect(res.status).toBe(201);
    expect(user).toMatchObject({ name: owner.name, email: owner.email, business: { name: owner.businessName } });
    expect(JSON.stringify(res.body)).not.toMatch(/password/i);
    const saved = await prisma.user.findUnique({ where: { id: user.id } });
    expect(saved.passwordHash).toMatch(/^\$2b\$/);
  });

  it('rejects the same email in a different case', async () => {
    const { owner } = await registerOwner();
    const { res } = await registerOwner({ email: owner.email.toUpperCase() });
    expect(res.status).toBe(409);
    expect(res.body.error.fields.email).toBeTruthy();
  });

  it.each([
    ['email', { email: 'nope' }],
    ['password', { password: 'short' }],
    ['password', { password: 'é'.repeat(40) }],
    ['businessName', { businessName: '   ' }],
  ])('rejects an invalid %s', async (field, change) => {
    const res = await request(app).post('/api/auth/register').send(newOwner(change));
    expect(res.status).toBe(400);
    expect(res.body.error.fields[field]).toBeTruthy();
  });
});

describe('login', () => {
  it('works with a differently cased email, and the token identifies the user', async () => {
    const { owner, user } = await registerOwner();
    const res = await login({ email: owner.email.toUpperCase(), password: owner.password });
    expect(res.status).toBe(200);
    const profile = await me(res.body.token);
    expect(profile.status).toBe(200);
    expect(profile.body.user).toEqual(user);
  });

  it('gives the same answer for a wrong password and an unknown email', async () => {
    const { owner } = await registerOwner();
    const wrong = await login({ email: owner.email, password: 'wrong-password' });
    const unknown = await login({ email: newOwner().email, password: 'wrong-password' });
    expect([wrong.status, unknown.status]).toEqual([401, 401]);
    expect(wrong.body).toEqual(unknown.body);
  });

  it('limits repeated failures', async () => {
    const strict = createApp({ checkDatabase: async () => {}, authAttemptLimit: 2 });
    const attempt = () => request(strict).post('/api/auth/login').send({ email: 'a@example.test', password: 'x' });
    await attempt();
    await attempt();
    const res = await attempt();
    expect(res.status).toBe(429);
    expect(res.body.error.message).toBeTruthy();
  });
});

describe('protected access', () => {
  it('rejects missing, forged and expired tokens', async () => {
    const { user } = await registerOwner();
    const secret = loadEnv().jwtSecret;
    expect((await request(app).get('/api/auth/me')).status).toBe(401);
    expect((await me(jwt.sign({ sub: user.id }, 'another-secret'))).status).toBe(401);
    expect((await me(jwt.sign({ sub: user.id }, secret, { expiresIn: -1 }))).status).toBe(401);
  });

  it('rejects a token whose user no longer exists', async () => {
    const { token, user } = await registerOwner();
    await prisma.user.delete({ where: { id: user.id } });
    expect((await me(token)).status).toBe(401);
  });
});
