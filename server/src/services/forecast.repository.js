import { prisma } from '../config/prisma.js';

export const forecastRepository = {
  hasSince: async (metal, since, isMock) => (
    await prisma.priceForecast.count({ where: { metal, isMock, createdAt: { gte: since } } })) > 0,
  save: (rows) => prisma.priceForecast.createMany({ data: rows }),
};
