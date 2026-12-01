const express = require('express');
const router = express.Router();
const Book = require('../models/Book');
const Member = require('../models/Member');
const Loan = require('../models/Loan');
const Library = require('../models/Library');
const { protect } = require('../middleware/auth');

// @route   GET /api/dashboard
// @desc    Role-aware dashboard summary scoped strictly to the user's library
router.get('/', protect, async (req, res) => {
  try {
    const libraryId = req.user.library._id || req.user.library;
    const library = await Library.findById(libraryId).lean();
    const finePerDay = library ? library.finePerDay : 5;
    const now = new Date();

    if (req.user.role === 'staff') {
      const [books, members, loans] = await Promise.all([
        Book.find({ library: libraryId }).lean(),
        Member.find({ library: libraryId }).lean(),
        Loan.find({ library: libraryId })
          .populate('book', 'title author isbn')
          .populate('member', 'name memberCode')
          .sort({ createdAt: -1 })
          .lean(),
      ]);

      const totalBooks = books.length;
      const totalCopies = books.reduce((sum, b) => sum + (b.totalCopies || 0), 0);
      const availableCopies = books.reduce((sum, b) => sum + (b.availableCopies || 0), 0);
      const totalMembers = members.length;
      const activeMembers = members.filter((m) => m.status === 'active').length;

      const activeLoans = loans.filter((l) => l.status === 'issued');
      const overdueLoans = activeLoans.filter((l) => new Date(l.dueDate) < now);
      const returnedLoans = loans.filter((l) => l.status === 'returned');

      let totalFinesCollected = 0;
      let pendingFines = 0;
      loans.forEach((l) => {
        if (l.status === 'returned') {
          if (l.finePaid) totalFinesCollected += l.fineAmount || 0;
          else pendingFines += l.fineAmount || 0;
        } else if (new Date(l.dueDate) < now) {
          const days = Math.floor((now - new Date(l.dueDate)) / (1000 * 60 * 60 * 24));
          pendingFines += days * finePerDay;
        }
      });

      const categoryMap = {};
      books.forEach((b) => {
        const cat = b.category || 'General';
        categoryMap[cat] = (categoryMap[cat] || 0) + 1;
      });
      const categoryBreakdown = Object.entries(categoryMap)
        .map(([category, count]) => ({ category, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 6);

      const lowStockBooks = books
        .filter((b) => b.availableCopies <= 1)
        .slice(0, 5);

      return res.json({
        role: 'staff',
        library,
        stats: {
          totalBooks,
          totalCopies,
          availableCopies,
          issuedCopies: totalCopies - availableCopies,
          totalMembers,
          activeMembers,
          activeLoans: activeLoans.length,
          overdueLoans: overdueLoans.length,
          returnedLoans: returnedLoans.length,
          totalFinesCollected,
          pendingFines,
        },
        categoryBreakdown,
        recentLoans: loans.slice(0, 6),
        lowStockBooks,
      });
    }

    // Student / Customer dashboard
    const [member, myLoans, availableBooksCount, recentBooks] = await Promise.all([
      Member.findOne({ user: req.user._id, library: libraryId }).lean(),
      Loan.find({ user: req.user._id, library: libraryId })
        .populate('book', 'title author isbn category shelfLocation')
        .sort({ createdAt: -1 })
        .lean(),
      Book.countDocuments({ library: libraryId, availableCopies: { $gt: 0 } }),
      Book.find({ library: libraryId, availableCopies: { $gt: 0 } })
        .sort({ createdAt: -1 })
        .limit(4)
        .lean(),
    ]);

    const activeLoans = myLoans.filter((l) => l.status === 'issued');
    const overdueLoans = activeLoans.filter((l) => new Date(l.dueDate) < now);
    const returnedLoans = myLoans.filter((l) => l.status === 'returned');

    let totalFines = 0;
    myLoans.forEach((l) => {
      if (l.status === 'returned' && !l.finePaid) {
        totalFines += l.fineAmount || 0;
      } else if (l.status === 'issued' && new Date(l.dueDate) < now) {
        const days = Math.floor((now - new Date(l.dueDate)) / (1000 * 60 * 60 * 24));
        totalFines += days * finePerDay;
      }
    });

    res.json({
      role: 'student',
      library,
      member,
      stats: {
        activeLoans: activeLoans.length,
        overdueLoans: overdueLoans.length,
        returnedLoans: returnedLoans.length,
        totalFines,
        availableBooksCount,
        maxBooksPerMember: library ? library.maxBooksPerMember : 5,
      },
      activeLoanList: activeLoans.slice(0, 5),
      recommendedBooks: recentBooks,
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to load dashboard data', error: error.message });
  }
});

module.exports = router;
