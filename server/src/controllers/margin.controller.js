import * as marginService from '../services/margin.service.js';
import { readHorizon } from '../utils/horizon.js';

export async function list(req, res) {
  res.json(await marginService.getMargins(req.app.locals, req.user, readHorizon(req.query)));
}

export async function getOne(req, res) {
  res.json(await marginService.getMargin(req.app.locals, req.user, req.params.productId, readHorizon(req.query)));
}
