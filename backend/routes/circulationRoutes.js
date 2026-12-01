const express = require('express');
const router = express.Router();
const Book = require('../models/Book');
const Member = require('../models/Member');
const Loan = require('../models/Loan');
const Library = require('../models/Library');
const { protect, staffOnly, studentOnly } = require('../middleware/auth');
const { sendBookIssueEmail } = require('../utils/emailService');

const calculateOverdueMeta = (loan, finePerDay = 5) => {
  const now = new Date();
  const due = new Date(loan.dueDate);
  const compareDate = loan.status === 'returned' && loan.returnDate ? new Date(loan.returnDate) : now;
  const diffMs = compareDate.getTime() - due.getTime();
  const overdueDays = diffMs > 0 ? Math.floor(diffMs / (1000 * 60 * 60 * 24)) : 0;
  const computedFine = loan.status === 'returned' ? loan.fineAmount : overdueDays * finePerDay;
  const isOverdue = loan.status === 'issued' && overdueDays > 0;
  return {
    ...loan,
    overdueDays,
    isOverdue,
    computedFine,
  };
};

// @route   GET /api/circulation/loans
// @desc    Get all circulation loan records for librarian's library (Staff only)
router.get('/loans', protect, staffOnly, async (req, res) => {
  try {
    const libraryId = req.user.library._id || req.user.library;
    const library = await Library.findById(libraryId);
    const finePerDay = library ? library.finePerDay : 5;
    const { status, search } = req.query;

    const filter = { library: libraryId };
    if (status === 'issued' || status === 'returned') {
      filter.status = status;
    } else if (status === 'overdue') {
      filter.status = 'issued';
      filter.dueDate = { $lt: new Date() };
    }

    let loans = await Loan.find(filter)
      .populate('book', 'title author isbn category shelfLocation')
      .populate('member', 'name email memberCode rollNumber phone')
      .populate('issuedBy', 'name role')
      .sort({ createdAt: -1 })
      .lean();

    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      loans = loans.filter(
        (l) =>
          (l.book?.title || '').toLowerCase().includes(q) ||
          (l.book?.isbn || '').toLowerCase().includes(q) ||
          (l.member?.name || '').toLowerCase().includes(q) ||
          (l.member?.memberCode || '').toLowerCase().includes(q)
      );
    }

    const enriched = loans.map((l) => calculateOverdueMeta(l, finePerDay));
    res.json({ loans: enriched, finePerDay });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch circulation records', error: error.message });
  }
});

// @route   POST /api/circulation/issue
// @desc    Staff issues a book to a library member (Staff only)
router.post('/issue', protect, staffOnly, async (req, res) => {
  try {
    const libraryId = req.user.library._id || req.user.library;
    const { bookId, memberId, dueDate, notes } = req.body;

    if (!bookId || !memberId) {
      return res.status(400).json({ message: 'Please select both a book and a member' });
    }

    const [library, book, member] = await Promise.all([
      Library.findById(libraryId),
      Book.findOne({ _id: bookId, library: libraryId }),
      Member.findOne({ _id: memberId, library: libraryId }),
    ]);

    if (!book) return res.status(404).json({ message: 'Book not found in your library' });
    if (!member) return res.status(404).json({ message: 'Member not found in your library' });

    if (member.status !== 'active') {
      return res.status(400).json({ message: 'Member account is currently suspended' });
    }

    if (book.availableCopies <= 0) {
      return res.status(400).json({ message: 'No available copies of this book right now' });
    }

    const duplicate = await Loan.findOne({
      library: libraryId,
      book: book._id,
      member: member._id,
      status: 'issued',
    });
    if (duplicate) {
      return res.status(400).json({ message: 'This member already has an active loan for this book' });
    }

    const activeCount = await Loan.countDocuments({
      library: libraryId,
      member: member._id,
      status: 'issued',
    });
    const maxBooks = library ? library.maxBooksPerMember : 5;
    if (activeCount >= maxBooks) {
      return res.status(400).json({
        message: `Member has reached the maximum allowed active books (${maxBooks})`,
      });
    }

    const defaultDays = library ? library.loanDurationDays : 14;
    const computedDueDate = dueDate
      ? new Date(dueDate)
      : new Date(Date.now() + defaultDays * 24 * 60 * 60 * 1000);

    const loan = await Loan.create({
      library: libraryId,
      book: book._id,
      member: member._id,
      user: member.user,
      issuedBy: req.user._id,
      issueDate: new Date(),
      dueDate: computedDueDate,
      status: 'issued',
      notes: (notes || '').trim(),
    });

    book.availableCopies -= 1;
    await book.save();

    await sendBookIssueEmail({
      to: member.email,
      name: member.name,
      bookTitle: book.title,
      libraryName: library ? library.name : 'SmartLibrary',
      dueDate: computedDueDate,
    });

    const populated = await Loan.findById(loan._id)
      .populate('book', 'title author isbn category')
      .populate('member', 'name email memberCode rollNumber');

    res.status(201).json({ message: 'Book issued successfully', loan: populated });
  } catch (error) {
    res.status(500).json({ message: 'Failed to issue book', error: error.message });
  }
});

// @route   POST /api/circulation/student-issue
// @desc    Student / Customer self-issues an available book from their selected library
router.post('/student-issue', protect, studentOnly, async (req, res) => {
  try {
    const libraryId = req.user.library._id || req.user.library;
    const { bookId, notes } = req.body;

    if (!bookId) {
      return res.status(400).json({ message: 'Book ID is required' });
    }

    const [library, book, member] = await Promise.all([
      Library.findById(libraryId),
      Book.findOne({ _id: bookId, library: libraryId }),
      Member.findOne({ user: req.user._id, library: libraryId }),
    ]);

    if (!book) return res.status(404).json({ message: 'Book not found in your library' });
    if (!member) return res.status(404).json({ message: 'Your membership record was not found' });

    if (member.status !== 'active') {
      return res.status(403).json({ message: 'Your library membership is currently suspended' });
    }

    if (book.availableCopies <= 0) {
      return res.status(400).json({ message: 'Sorry, no copies are currently available' });
    }

    const duplicate = await Loan.findOne({
      library: libraryId,
      book: book._id,
      member: member._id,
      status: 'issued',
    });
    if (duplicate) {
      return res.status(400).json({ message: 'You have already issued this book' });
    }

    const activeCount = await Loan.countDocuments({
      library: libraryId,
      member: member._id,
      status: 'issued',
    });
    const maxBooks = library ? library.maxBooksPerMember : 5;
    if (activeCount >= maxBooks) {
      return res.status(400).json({
        message: `You have reached the maximum borrowing limit of ${maxBooks} books`,
      });
    }

    const loanDays = library ? library.loanDurationDays : 14;
    const dueDate = new Date(Date.now() + loanDays * 24 * 60 * 60 * 1000);

    const loan = await Loan.create({
      library: libraryId,
      book: book._id,
      member: member._id,
      user: req.user._id,
      issuedBy: req.user._id,
      issueDate: new Date(),
      dueDate,
      status: 'issued',
      notes: (notes || 'Self-issued via Student Portal').trim(),
    });

    book.availableCopies -= 1;
    await book.save();

    await sendBookIssueEmail({
      to: member.email,
      name: member.name,
      bookTitle: book.title,
      libraryName: library ? library.name : 'SmartLibrary',
      dueDate,
    });

    const populated = await Loan.findById(loan._id).populate('book', 'title author isbn category');

    res.status(201).json({
      message: `Book "${book.title}" issued successfully!`,
      loan: populated,
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to issue book', error: error.message });
  }
});

// Shared handler for returning a book (Staff only)
const handleReturnBook = async (req, res) => {
  try {
    const libraryId = req.user.library._id || req.user.library;
    const loan = await Loan.findOne({ _id: req.params.id, library: libraryId });

    if (!loan) {
      return res.status(404).json({ message: 'Loan record not found' });
    }
    if (loan.status === 'returned') {
      return res.status(400).json({ message: 'This book has already been returned' });
    }

    const library = await Library.findById(libraryId);
    const finePerDay = library ? library.finePerDay : 5;
    const now = new Date();
    const diffMs = now.getTime() - new Date(loan.dueDate).getTime();
    const overdueDays = diffMs > 0 ? Math.floor(diffMs / (1000 * 60 * 60 * 24)) : 0;

    loan.status = 'returned';
    loan.returnDate = now;
    loan.fineAmount = overdueDays * finePerDay;
    if (loan.fineAmount === 0) loan.finePaid = true;
    await loan.save();

    const book = await Book.findById(loan.book);
    if (book) {
      book.availableCopies = Math.min(book.totalCopies, book.availableCopies + 1);
      await book.save();
    }

    res.json({
      message:
        loan.fineAmount > 0
          ? `Book returned. Overdue fine: ₹${loan.fineAmount}`
          : 'Book returned successfully with no fine',
      loan,
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to process return', error: error.message });
  }
};

router.put('/return/:id', protect, staffOnly, handleReturnBook);
router.post('/return/:id', protect, staffOnly, handleReturnBook);

// @route   PUT /api/circulation/renew/:id
// @desc    Extend due date by 7 days (Staff only)
router.put('/renew/:id', protect, staffOnly, async (req, res) => {
  try {
    const libraryId = req.user.library._id || req.user.library;
    const loan = await Loan.findOne({ _id: req.params.id, library: libraryId, status: 'issued' });
    if (!loan) {
      return res.status(404).json({ message: 'Active loan record not found' });
    }

    const extraDays = Number(req.body.days) || 7;
    const baseDate = new Date(Math.max(Date.now(), new Date(loan.dueDate).getTime()));
    loan.dueDate = new Date(baseDate.getTime() + extraDays * 24 * 60 * 60 * 1000);
    await loan.save();

    res.json({ message: `Due date extended by ${extraDays} days`, loan });
  } catch (error) {
    res.status(500).json({ message: 'Failed to renew loan', error: error.message });
  }
});

// @route   PUT /api/circulation/pay-fine/:id
// @desc    Mark overdue fine as paid (Staff only)
router.put('/pay-fine/:id', protect, staffOnly, async (req, res) => {
  try {
    const libraryId = req.user.library._id || req.user.library;
    const loan = await Loan.findOne({ _id: req.params.id, library: libraryId });
    if (!loan) {
      return res.status(404).json({ message: 'Loan record not found' });
    }

    loan.finePaid = true;
    await loan.save();
    res.json({ message: 'Fine marked as paid', loan });
  } catch (error) {
    res.status(500).json({ message: 'Failed to update fine status', error: error.message });
  }
});

// @route   GET /api/circulation/my-loans
// @desc    Get logged-in student's own loan records
router.get('/my-loans', protect, async (req, res) => {
  try {
    const libraryId = req.user.library._id || req.user.library;
    const library = await Library.findById(libraryId);
    const finePerDay = library ? library.finePerDay : 5;

    const loans = await Loan.find({ user: req.user._id, library: libraryId })
      .populate('book', 'title author isbn category shelfLocation')
      .sort({ createdAt: -1 })
      .lean();

    const enriched = loans.map((l) => calculateOverdueMeta(l, finePerDay));
    res.json({ loans: enriched, finePerDay });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch your loans', error: error.message });
  }
});

module.exports = router;
