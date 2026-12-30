import { prisma } from '../config/prisma.js';

export const marketRepository = {
  save: (rows) => prisma.metalPriceSnapshot.createMany({ data: rows, skipDuplicates: true }),
  findSince: (metal, since, isMock) => prisma.metalPriceSnapshot.findMany({
    where: { metal, isMock, pricedAt: { gte: since } },
    orderBy: { pricedAt: 'asc' },
  }),
  findLatest: (metal, isMock) => prisma.metalPriceSnapshot.findFirst({
    where: { metal, isMock },
    orderBy: { pricedAt: 'desc' },
  }),
};
