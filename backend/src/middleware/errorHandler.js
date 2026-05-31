function notFound(req, res, next) {
  res.status(404);
  next(new Error(`Route not found: ${req.originalUrl}`));
}

function errorHandler(err, req, res, next) {
  let statusCode = err.statusCode || res.statusCode;

  if (!statusCode || statusCode < 400) {
    statusCode = 500;
  }

  // Handle Mongoose Errors
  if (err.name === "ValidationError") {
    statusCode = 400;
  }

  if (err.name === "CastError") {
    statusCode = 404;
    err.message = "Resource not found (Invalid ID)";
  }

  if (err.code === 11000) {
    statusCode = 409;
  }

  // Log error for debugging
  console.error(`[Error] ${req.method} ${req.originalUrl}: ${err.message}`);
  if (statusCode === 500) {
    console.error(err.stack);
  }

  res.status(statusCode).json({
    message: err.code === 11000 ? "A record with this value already exists." : err.message,
    stack: process.env.NODE_ENV === "production" ? undefined : err.stack
  });
}

module.exports = {
  notFound,
  errorHandler
};

