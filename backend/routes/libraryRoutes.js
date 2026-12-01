const express = require('express');
const router = express.Router();
const Library = require('../models/Library');
const Book = require('../models/Book');
const Member = require('../models/Member');
const { protect, staffOnly } = require('../middleware/auth');

// @route   GET /api/libraries
// @desc    Public list of active libraries (used on Landing Page & Customer Sign Up dropdown)
router.get('/', async (req, res) => {
  try {
    const libraries = await Library.find({ isActive: true })
      .select('name code city address description finePerDay maxBooksPerMember loanDurationDays createdAt')
      .sort({ createdAt: -1 })
      .lean();

    const enriched = await Promise.all(
      libraries.map(async (lib) => {
        const [bookCount, memberCount] = await Promise.all([
          Book.countDocuments({ library: lib._id }),
          Member.countDocuments({ library: lib._id }),
        ]);
        return { ...lib, bookCount, memberCount };
      })
    );

    res.json({ libraries: enriched });
  } catch (error) {
    res.status(500).json({ message: 'Failed to load libraries', error: error.message });
  }
});

// @route   GET /api/libraries/my
// @desc    Get current user's library details
router.get('/my', protect, async (req, res) => {
  try {
    const library = await Library.findById(req.user.library._id || req.user.library);
    if (!library) {
      return res.status(404).json({ message: 'Library not found' });
    }
    res.json({ library });
  } catch (error) {
    res.status(500).json({ message: 'Failed to load library details', error: error.message });
  }
});

// @route   PUT /api/libraries/my
// @desc    Update library settings (Staff only)
router.put('/my', protect, staffOnly, async (req, res) => {
  try {
    const libraryId = req.user.library._id || req.user.library;
    const {
      name,
      city,
      address,
      phone,
      email,
      description,
      finePerDay,
      maxBooksPerMember,
      loanDurationDays,
    } = req.body;

    const library = await Library.findById(libraryId);
    if (!library) {
      return res.status(404).json({ message: 'Library not found' });
    }

    if (name) library.name = name.trim();
    if (city !== undefined) library.city = city.trim();
    if (address !== undefined) library.address = address.trim();
    if (phone !== undefined) library.phone = phone.trim();
    if (email !== undefined) library.email = email.trim().toLowerCase();
    if (description !== undefined) library.description = description.trim();
    if (finePerDay !== undefined) library.finePerDay = Math.max(0, Number(finePerDay));
    if (maxBooksPerMember !== undefined) library.maxBooksPerMember = Math.max(1, Number(maxBooksPerMember));
    if (loanDurationDays !== undefined) library.loanDurationDays = Math.max(1, Number(loanDurationDays));

    await library.save();
    res.json({ message: 'Library settings updated successfully', library });
  } catch (error) {
    res.status(500).json({ message: 'Failed to update library settings', error: error.message });
  }
});

module.exports = router;
