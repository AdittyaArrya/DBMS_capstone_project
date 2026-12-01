const express = require('express');
const router = express.Router();
const multer = require('multer');
const Book = require('../models/Book');
const Loan = require('../models/Loan');
const { protect, staffOnly } = require('../middleware/auth');
const { parseBooksCSV } = require('../utils/csvParser');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB max
});

// @route   GET /api/books/categories
// @desc    Get distinct book categories for the user's library
router.get('/categories', protect, async (req, res) => {
  try {
    const libraryId = req.user.library._id || req.user.library;
    const categories = await Book.distinct('category', { library: libraryId });
    res.json({ categories: categories.filter(Boolean).sort() });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch categories', error: error.message });
  }
});

// @route   GET /api/books
// @desc    Get books scoped to the logged-in user's library (supports search, category, availability)
router.get('/', protect, async (req, res) => {
  try {
    const libraryId = req.user.library._id || req.user.library;
    const { search, category, availability } = req.query;

    const filter = { library: libraryId };
    if (category && category !== 'all') {
      filter.category = category;
    }
    if (availability === 'available') {
      filter.availableCopies = { $gt: 0 };
    } else if (availability === 'unavailable') {
      filter.availableCopies = 0;
    }
    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [{ title: regex }, { author: regex }, { isbn: regex }, { category: regex }];
    }

    const books = await Book.find(filter).sort({ createdAt: -1 });
    res.json({ books });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch books', error: error.message });
  }
});

// @route   POST /api/books
// @desc    Add a single book to staff's library (Staff only)
router.post('/', protect, staffOnly, async (req, res) => {
  try {
    const libraryId = req.user.library._id || req.user.library;
    const {
      title,
      author,
      isbn,
      category,
      publisher,
      publishedYear,
      totalCopies,
      shelfLocation,
      description,
    } = req.body;

    if (!title || !author || !isbn) {
      return res.status(400).json({ message: 'Title, author, and ISBN are required' });
    }

    const existing = await Book.findOne({ library: libraryId, isbn: isbn.trim() });
    if (existing) {
      return res.status(400).json({ message: 'A book with this ISBN already exists in your library' });
    }

    const copies = Math.max(1, Number(totalCopies) || 1);

    const book = await Book.create({
      library: libraryId,
      title: title.trim(),
      author: author.trim(),
      isbn: isbn.trim(),
      category: (category || 'General').trim(),
      publisher: (publisher || '').trim(),
      publishedYear: Number(publishedYear) || new Date().getFullYear(),
      totalCopies: copies,
      availableCopies: copies,
      shelfLocation: (shelfLocation || 'A-01').trim(),
      description: (description || '').trim(),
      addedBy: req.user._id,
    });

    res.status(201).json({ message: 'Book added successfully', book });
  } catch (error) {
    res.status(500).json({ message: 'Failed to add book', error: error.message });
  }
});

// @route   POST /api/books/bulk
// @desc    Bulk upload books via CSV/JSON file OR JSON array (Staff only)
router.post('/bulk', protect, staffOnly, upload.single('file'), async (req, res) => {
  try {
    const libraryId = req.user.library._id || req.user.library;
    let rawItems = [];

    if (req.file) {
      const content = req.file.buffer.toString('utf-8');
      const fileName = (req.file.originalname || '').toLowerCase();
      if (fileName.endsWith('.json')) {
        const parsed = JSON.parse(content);
        rawItems = Array.isArray(parsed) ? parsed : parsed.books || [];
      } else {
        rawItems = parseBooksCSV(content);
      }
    } else if (Array.isArray(req.body.books)) {
      rawItems = req.body.books;
    } else {
      return res.status(400).json({ message: 'Please upload a CSV/JSON file or provide a books array' });
    }

    if (!rawItems.length) {
      return res.status(400).json({ message: 'No valid book rows found in the uploaded file' });
    }

    const existingBooks = await Book.find({ library: libraryId }).select('isbn').lean();
    const existingIsbns = new Set(existingBooks.map((b) => b.isbn.trim().toLowerCase()));

    const toInsert = [];
    const errors = [];

    rawItems.forEach((item, index) => {
      const rowNum = index + 2; // accounting for CSV header
      const title = (item.title || '').toString().trim();
      const author = (item.author || '').toString().trim();
      const isbn = (item.isbn || '').toString().trim();

      if (!title || !author || !isbn) {
        errors.push(`Row ${rowNum}: Missing required field (title, author, or isbn)`);
        return;
      }

      if (existingIsbns.has(isbn.toLowerCase())) {
        errors.push(`Row ${rowNum}: Duplicate ISBN "${isbn}" skipped`);
        return;
      }

      existingIsbns.add(isbn.toLowerCase());
      const copies = Math.max(1, Number(item.totalCopies) || 1);
      const avail =
        item.availableCopies !== undefined && item.availableCopies !== ''
          ? Math.min(copies, Math.max(0, Number(item.availableCopies)))
          : copies;

      toInsert.push({
        library: libraryId,
        title,
        author,
        isbn,
        category: (item.category || 'General').toString().trim() || 'General',
        publisher: (item.publisher || '').toString().trim(),
        publishedYear: Number(item.publishedYear) || new Date().getFullYear(),
        totalCopies: copies,
        availableCopies: avail,
        shelfLocation: (item.shelfLocation || 'A-01').toString().trim() || 'A-01',
        description: (item.description || '').toString().trim(),
        addedBy: req.user._id,
      });
    });

    let inserted = [];
    if (toInsert.length > 0) {
      inserted = await Book.insertMany(toInsert, { ordered: false });
    }

    res.status(201).json({
      message: `Bulk upload complete: ${inserted.length} book(s) added, ${errors.length} skipped.`,
      insertedCount: inserted.length,
      skippedCount: errors.length,
      errors: errors.slice(0, 20),
    });
  } catch (error) {
    res.status(500).json({ message: 'Bulk upload failed', error: error.message });
  }
});

// @route   PUT /api/books/:id
// @desc    Update a book (Staff only)
router.put('/:id', protect, staffOnly, async (req, res) => {
  try {
    const libraryId = req.user.library._id || req.user.library;
    const book = await Book.findOne({ _id: req.params.id, library: libraryId });
    if (!book) {
      return res.status(404).json({ message: 'Book not found in your library' });
    }

    const activeLoansCount = await Loan.countDocuments({
      book: book._id,
      library: libraryId,
      status: 'issued',
    });

    const {
      title,
      author,
      isbn,
      category,
      publisher,
      publishedYear,
      totalCopies,
      shelfLocation,
      description,
    } = req.body;

    if (totalCopies !== undefined) {
      const newTotal = Number(totalCopies);
      if (newTotal < activeLoansCount) {
        return res.status(400).json({
          message: `Cannot set total copies below currently issued count (${activeLoansCount})`,
        });
      }
      book.totalCopies = newTotal;
      book.availableCopies = newTotal - activeLoansCount;
    }

    if (title) book.title = title.trim();
    if (author) book.author = author.trim();
    if (isbn) book.isbn = isbn.trim();
    if (category) book.category = category.trim();
    if (publisher !== undefined) book.publisher = publisher.trim();
    if (publishedYear !== undefined) book.publishedYear = Number(publishedYear);
    if (shelfLocation !== undefined) book.shelfLocation = shelfLocation.trim();
    if (description !== undefined) book.description = description.trim();

    await book.save();
    res.json({ message: 'Book updated successfully', book });
  } catch (error) {
    res.status(500).json({ message: 'Failed to update book', error: error.message });
  }
});

// @route   DELETE /api/books/:id
// @desc    Delete a book if it has no active loans (Staff only)
router.delete('/:id', protect, staffOnly, async (req, res) => {
  try {
    const libraryId = req.user.library._id || req.user.library;
    const book = await Book.findOne({ _id: req.params.id, library: libraryId });
    if (!book) {
      return res.status(404).json({ message: 'Book not found in your library' });
    }

    const activeLoans = await Loan.countDocuments({ book: book._id, status: 'issued' });
    if (activeLoans > 0) {
      return res.status(400).json({
        message: 'Cannot delete book while copies are currently issued. Return active loans first.',
      });
    }

    await book.deleteOne();
    res.json({ message: 'Book deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to delete book', error: error.message });
  }
});

module.exports = router;
