/** 404 handler for unmatched routes. */
export function notFound(req, res) {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
}

/**
 * Central error handler. Turns the mongoose errors we actually expect into
 * useful 400s instead of a blanket 500, so the React app can show something
 * meaningful to the person on the other end.
 */
// eslint-disable-next-line no-unused-vars -- Express identifies this by arity
export function errorHandler(err, req, res, next) {
  let status = err.statusCode || 500;
  let message = err.message || 'Something went wrong';

  if (err.name === 'ValidationError') {
    status = 400;
    message = Object.values(err.errors).map((e) => e.message).join('. ');
  }

  if (err.name === 'CastError') {
    status = 400;
    message = `Invalid ${err.path}: ${err.value}`;
  }

  if (err.code === 11000) {
    status = 409;
    const field = Object.keys(err.keyValue || {})[0] || 'value';
    message =
      field === 'status'
        ? 'That member already has this title on loan'
        : `A record with that ${field} already exists`;
  }

  if (status === 500) console.error(err);

  res.status(status).json({ message });
}

/** Wrap an async route handler so rejected promises reach errorHandler. */
export const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);
