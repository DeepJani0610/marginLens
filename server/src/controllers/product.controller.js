import * as productService from '../services/product.service.js';

export async function list(req, res) {
  res.json({ products: await productService.listProducts(req.user.businessId) });
}

export async function create(req, res) {
  res.status(201).json({ product: await productService.createProduct(req.user, req.body, req.app.locals.market) });
}

export async function update(req, res) {
  res.json({ product: await productService.updateProduct(req.user, req.params.id, req.body, req.app.locals.market) });
}

export async function remove(req, res) {
  await productService.deleteProduct(req.user.businessId, req.params.id);
  res.status(204).end();
}
