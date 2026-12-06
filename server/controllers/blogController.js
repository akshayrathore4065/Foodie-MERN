const { Blog } = require('../models');
const asyncHandler = require('../utils/asyncHandler');

const getBlogs = asyncHandler(async (req, res) => {
  res.json(await Blog.find().select('-content').sort({ _id: 1 }));
});

const getBlogBySlug = asyncHandler(async (req, res) => {
  const b = await Blog.findOne({ slug: req.params.slug });
  if (!b) return res.status(404).json({ message: 'Blog not found' });
  res.json(b);
});

module.exports = { getBlogs, getBlogBySlug };
