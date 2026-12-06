function notFound(req, res) {
  res.status(404).json({ message: `Route not found: ${req.originalUrl}` });
}

function errorHandler(err, req, res, next) {
  console.error('Server error:', err.message);
  res.status(err.statusCode || 500).json({ message: err.message || 'Internal server error' });
}

module.exports = { notFound, errorHandler };
