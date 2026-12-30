import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { loadEnv } from '../config/env.js';
import { prisma } from '../config/prisma.js';
import { HttpError } from '../utils/httpError.js';

const { jwtSecret } = loadEnv();
const HASH_ROUNDS = 12;
// Compared when the email is unknown, so both failures take the same time.
const PLACEHOLDER_HASH = bcrypt.hashSync('no-such-user', HASH_ROUNDS);

function createSession(user) {
  const token = jwt.sign({ sub: user.id }, jwtSecret, { algorithm: 'HS256', expiresIn: '1d' });
  return { token, user: toPublicUser(user) };
}

export function toPublicUser({ id, name, email, business }) {
  return {
    id,
    name,
    email,
    business: { id: business.id, name: business.name, importDutyPct: business.importDutyPct },
  };
}

export async function register({ businessName, name, email, password }) {
  const passwordHash = await bcrypt.hash(password, HASH_ROUNDS);
  try {
    const user = await prisma.user.create({
      data: { name, email, passwordHash, business: { create: { name: businessName } } },
      include: { business: true },
    });
    return createSession(user);
  } catch (error) {
    if (error.code === 'P2002') {
      const message = 'An account with this email already exists';
      throw new HttpError(409, message, { email: message });
    }
    throw error;
  }
}

export async function login({ email, password }) {
  const user = await prisma.user.findUnique({ where: { email }, include: { business: true } });
  const matches = await bcrypt.compare(password, user?.passwordHash ?? PLACEHOLDER_HASH);
  if (!user || !matches) throw new HttpError(401, 'Email or password is incorrect');
  return createSession(user);
}

export async function findSessionUser(token) {
  let userId;
  try {
    userId = jwt.verify(token, jwtSecret, { algorithms: ['HS256'] }).sub;
  } catch {
    return null;
  }
  return prisma.user.findUnique({ where: { id: userId }, include: { business: true } });
}
