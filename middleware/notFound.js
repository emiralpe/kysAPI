const notFoundHandler = (req, res, next) => {
  const error = new Error(
    `Endpoint bulunamadi: ${req.method} ${req.originalUrl}`
  );
  error.statusCode = 404;
  error.errors = [];
  return next(error);
};

module.exports = notFoundHandler;
