// 404 for routes that don't exist
function notFound(req, res) {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
}

// Turns any thrown error into a clean JSON response
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  let status = err.statusCode || 500;
  let message = err.message || "Something went wrong";

  // Malformed JSON request body
  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    status = 400;
    message = "Invalid JSON format in request body";
  }

  // Request body too large
  if (err.type === "entity.too.large") {
    status = 413;
    message = "Request payload is too large";
  }

  // Invalid MongoDB id, e.g. /api/projects/abc
  if (err.name === "CastError") {
    status = 404;
    message = "Item not found";
  }

  // Schema validation failed: join all messages
  if (err.name === "ValidationError") {
    status = 400;
    message = Object.values(err.errors).map((e) => e.message).join(". ");
  }

  // Unique field already used (email / username)
  if (err.code === 11000) {
    status = 400;
    const field = Object.keys(err.keyValue || {})[0] || "field";
    message = `This ${field} is already registered`;
  }

  if (status === 500) console.error(err);
  res.status(status).json({ message });
}

module.exports = { notFound, errorHandler };
