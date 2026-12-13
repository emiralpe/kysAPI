const isProduction = process.env.NODE_ENV === 'production';

const formatValidationError = (err) =>
  Object.entries(err.errors || {}).map(([field, detail]) => ({
    field,
    message: detail.message,
  }));

const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || err.status || 500;
  let message = err.message || 'Sunucu hatasi.';
  let errors = Array.isArray(err.errors)
    ? err.errors
    : formatValidationError(err);

  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = 'Girilen veriler gecersiz.';
  } else if (err.name === 'CastError') {
    statusCode = 400;
    message = 'Gecersiz ObjectId veya veri tipi.';
    errors = [{ field: err.path, message: err.message }];
  } else if (err.code === 11000) {
    statusCode = 400;
    const field = Object.keys(err.keyPattern || err.keyValue || {})[0] || 'alan';
    message = `Bu ${field} degeri zaten kayitli.`;
    errors = [{ field, message }];
  } else if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Gecersiz veya bozuk JWT token.';
    errors = [{ message }];
  } else if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'JWT tokenin suresi dolmus.';
    errors = [{ message }];
  }

  if (statusCode >= 500 && isProduction) {
    message = 'Sunucu hatasi.';
  }

  const response = {
    success: false,
    message,
    data: null,
    errors,
  };

  if (!isProduction && err.stack) {
    response.stack = err.stack;
  }

  return res.status(statusCode).json(response);
};

module.exports = {
  errorHandler,
};
