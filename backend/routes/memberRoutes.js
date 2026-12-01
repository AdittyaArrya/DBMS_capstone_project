const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Member = require('../models/Member');
const Loan = require('../models/Loan');
const Library = require('../models/Library');
const { protect, staffOnly } = require('../middleware/auth');
const { sendWelcomeEmail } = require('../utils/emailService');

const generateMemberCode = () => `MEM-${Math.floor(10000 + Math.random() * 90000)}`;

// @route   GET /api/members
// @desc    List all members of the librarian's library (Staff only)
router.get('/', protect, staffOnly, async (req, res) => {
  try {
    const libraryId = req.user.library._id || req.user.library;
    const { search, status } = req.query;

    const filter = { library: libraryId };
    if (status && status !== 'all') {
      filter.status = status;
    }
    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [
        { name: regex },
        { email: regex },
        { memberCode: regex },
        { rollNumber: regex },
        { phone: regex },
      ];
    }

    const members = await Member.find(filter).sort({ createdAt: -1 }).lean();

    const activeLoansAgg = await Loan.aggregate([
      { $match: { library: libraryId, status: 'issued' } },
      { $group: { _id: '$member', activeLoans: { $sum: 1 } } },
    ]);
    const loanMap = {};
    activeLoansAgg.forEach((row) => {
      loanMap[row._id.toString()] = row.activeLoans;
    });

    const enriched = members.map((m) => ({
      ...m,
      activeLoans: loanMap[m._id.toString()] || 0,
    }));

    res.json({ members: enriched });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch members', error: error.message });
  }
});

// @route   POST /api/members
// @desc    Librarian registers a new customer/student directly from admin dashboard (Staff only)
router.post('/', protect, staffOnly, async (req, res) => {
  try {
    const libraryId = req.user.library._id || req.user.library;
    const { name, email, phone, rollNumber, department, password } = req.body;

    if (!name || !email) {
      return res.status(400).json({ message: 'Member name and email are required' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(400).json({ message: 'A user account with this email already exists' });
    }

    const tempPassword = password && password.trim().length >= 6 ? password.trim() : 'Library@123';
    const library = await Library.findById(libraryId);

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: tempPassword,
      phone: (phone || '').trim(),
      role: 'student',
      library: libraryId,
    });

    const member = await Member.create({
      user: user._id,
      library: libraryId,
      memberCode: generateMemberCode(),
      name: user.name,
      email: user.email,
      phone: user.phone,
      rollNumber: (rollNumber || '').trim(),
      department: (department || 'General').trim(),
      status: 'active',
    });

    const emailResult = await sendWelcomeEmail({
      to: user.email,
      name: user.name,
      role: 'student',
      libraryName: library ? library.name : 'SmartLibrary',
      libraryCode: library ? library.code : 'LIB',
      memberCode: member.memberCode,
      tempPassword,
    });

    res.status(201).json({
      message: 'Member registered successfully',
      member: { ...member.toObject(), activeLoans: 0 },
      tempPassword,
      emailSent: emailResult.sent,
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to register member', error: error.message });
  }
});

// @route   PUT /api/members/:id
// @desc    Update member details or toggle status (Staff only)
router.put('/:id', protect, staffOnly, async (req, res) => {
  try {
    const libraryId = req.user.library._id || req.user.library;
    const member = await Member.findOne({ _id: req.params.id, library: libraryId });
    if (!member) {
      return res.status(404).json({ message: 'Member not found' });
    }

    const { name, phone, rollNumber, department, status } = req.body;
    if (name) member.name = name.trim();
    if (phone !== undefined) member.phone = phone.trim();
    if (rollNumber !== undefined) member.rollNumber = rollNumber.trim();
    if (department !== undefined) member.department = department.trim();
    if (status && ['active', 'suspended'].includes(status)) {
      member.status = status;
      await User.findByIdAndUpdate(member.user, { isActive: status === 'active' });
    }

    await member.save();
    res.json({ message: 'Member updated successfully', member });
  } catch (error) {
    res.status(500).json({ message: 'Failed to update member', error: error.message });
  }
});

// @route   DELETE /api/members/:id
// @desc    Delete member & associated student user if no active loans (Staff only)
router.delete('/:id', protect, staffOnly, async (req, res) => {
  try {
    const libraryId = req.user.library._id || req.user.library;
    const member = await Member.findOne({ _id: req.params.id, library: libraryId });
    if (!member) {
      return res.status(404).json({ message: 'Member not found' });
    }

    const activeLoans = await Loan.countDocuments({ member: member._id, status: 'issued' });
    if (activeLoans > 0) {
      return res.status(400).json({
        message: 'Cannot remove member with active issued books. Return their books first.',
      });
    }

    await User.findByIdAndDelete(member.user);
    await member.deleteOne();
    res.json({ message: 'Member deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to delete member', error: error.message });
  }
});

module.exports = router;
