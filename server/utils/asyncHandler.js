const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch((err) => {
    console.error(`[${req.method} ${req.originalUrl}]`, err);
    res.status(500).json({ message: 'Something went wrong. Please try again.' });
  });

module.exports = asyncHandler;
