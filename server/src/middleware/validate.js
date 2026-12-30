import { HttpError } from '../utils/httpError.js';

export function validate(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body ?? {});
    if (result.success) {
      req.body = result.data;
      return next();
    }
    const fields = {};
    for (const issue of result.error.issues) fields[issue.path.join('.')] ??= issue.message;
    return next(new HttpError(400, 'Check the highlighted fields', fields));
  };
}
