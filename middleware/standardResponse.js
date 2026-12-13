const standardResponse = (req, res, next) => {
  const originalJson = res.json.bind(res);

  res.json = (body) => {
    if (
      body &&
      typeof body === 'object' &&
      'success' in body &&
      !Object.prototype.hasOwnProperty.call(body, 'data')
    ) {
      return originalJson({ ...body, data: null });
    }

    return originalJson(body);
  };

  return next();
};

module.exports = standardResponse;
