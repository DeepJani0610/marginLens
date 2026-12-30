import { HttpError } from './httpError.js';
import { horizonSchema } from './schemas.js';

export function readHorizon(query) {
  const result = horizonSchema.safeParse(query.days);
  if (!result.success) throw new HttpError(400, 'Choose 7, 15 or 30 days');
  return result.data;
}
