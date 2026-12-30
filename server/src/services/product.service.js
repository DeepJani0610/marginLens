import { prisma } from '../config/prisma.js';
import { evaluateProduct } from '../pricing/engine.js';
import { HttpError } from '../utils/httpError.js';

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const hideBusinessId = { businessId: true };
const notFound = () => new HttpError(404, 'Product not found');

export function listProducts(businessId) {
  return prisma.product.findMany({
    where: { businessId },
    omit: hideBusinessId,
    orderBy: { createdAt: 'desc' },
  });
}

export async function getProduct(businessId, id) {
  const product = UUID.test(id)
    && await prisma.product.findFirst({ where: { id, businessId }, omit: hideBusinessId });
  if (!product) throw notFound();
  return product;
}

// The rate (duty included) and margin at the moment of a price change. Empty if no metal price is saved yet.
function pricingContext(product, rates, dutyPct) {
  if (!rates[product.metal]) return {};
  const { metalRate, marginPct } = evaluateProduct(product, rates[product.metal], dutyPct);
  return { metalRate, marginPct };
}

export async function createProduct({ businessId, business }, data, market) {
  const rates = await market.getSavedRates();
  return prisma.$transaction(async (tx) => {
    const product = await tx.product.create({ data: { ...data, businessId }, omit: hideBusinessId });
    await tx.pricingHistory.create({
      data: {
        businessId,
        productId: product.id,
        newSellingPrice: product.sellingPrice,
        ...pricingContext(product, rates, business.importDutyPct),
      },
    });
    return product;
  });
}

export async function updateProduct({ businessId, business }, id, data, market) {
  if (!UUID.test(id)) throw notFound();
  const rates = await market.getSavedRates();
  return prisma.$transaction(async (tx) => {
    const previous = await tx.product.findFirst({ where: { id, businessId } });
    if (!previous) throw notFound();
    const product = await tx.product.update({ where: { id, businessId }, data, omit: hideBusinessId });
    if (!previous.sellingPrice.equals(product.sellingPrice)) {
      await tx.pricingHistory.create({
        data: {
          businessId,
          productId: id,
          oldSellingPrice: previous.sellingPrice,
          newSellingPrice: product.sellingPrice,
          ...pricingContext(product, rates, business.importDutyPct),
        },
      });
    }
    return product;
  });
}

export async function deleteProduct(businessId, id) {
  if (!UUID.test(id)) throw notFound();
  const { count } = await prisma.product.deleteMany({ where: { id, businessId } });
  if (count === 0) throw notFound();
}
