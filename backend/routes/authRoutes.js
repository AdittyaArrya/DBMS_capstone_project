const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Library = require('../models/Library');
const Member = require('../models/Member');
const { protect } = require('../middleware/auth');
const { sendWelcomeEmail } = require('../utils/emailService');

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '7d' });
};

const generateLibraryCode = (name) => {
  const prefix = name
    .replace(/[^a-zA-Z0-9]/g, '')
    .substring(0, 4)
    .toUpperCase() || 'LIB';
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${rand}`;
};

const generateMemberCode = () => {
  const rand = Math.floor(10000 + Math.random() * 90000);
  return `MEM-${rand}`;
};

// @route   POST /api/auth/register
// @desc    Register as Librarian (creates new library) OR Customer/Student (joins selected library)
router.post('/register', async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      phone,
      role,
      // Librarian fields
      libraryName,
      libraryCity,
      libraryAddress,
      libraryDescription,
      // Customer/Student fields
      libraryId,
      rollNumber,
      department,
    } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required' });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters long' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(400).json({ message: 'An account with this email already exists' });
    }

    const accountRole = role === 'staff' ? 'staff' : 'student';
    let targetLibrary = null;
    let createdMember = null;

    if (accountRole === 'staff') {
      if (!libraryName || !libraryName.trim()) {
        return res.status(400).json({ message: 'Library name is required for Librarian signup' });
      }

      targetLibrary = await Library.create({
        name: libraryName.trim(),
        code: generateLibraryCode(libraryName.trim()),
        city: (libraryCity || 'Gurugram, Haryana').trim(),
        address: (libraryAddress || '').trim(),
        phone: (phone || '').trim(),
        email: normalizedEmail,
        description: (libraryDescription || 'Centralized digital library and book circulation hub.').trim(),
      });
    } else {
      if (!libraryId) {
        return res.status(400).json({ message: 'Please select a library to join' });
      }

      targetLibrary = await Library.findById(libraryId);
      if (!targetLibrary || !targetLibrary.isActive) {
        return res.status(404).json({ message: 'Selected library was not found' });
      }
    }

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      phone: (phone || '').trim(),
      role: accountRole,
      library: targetLibrary._id,
    });

    if (accountRole === 'staff') {
      targetLibrary.owner = user._id;
      await targetLibrary.save();
    } else {
      createdMember = await Member.create({
        user: user._id,
        library: targetLibrary._id,
        memberCode: generateMemberCode(),
        name: user.name,
        email: user.email,
        phone: user.phone,
        rollNumber: (rollNumber || '').trim(),
        department: (department || 'General').trim(),
        status: 'active',
      });
    }

    // Send Welcome / Account Created Confirmation Email
    const emailResult = await sendWelcomeEmail({
      to: user.email,
      name: user.name,
      role: user.role,
      libraryName: targetLibrary.name,
      libraryCode: targetLibrary.code,
      memberCode: createdMember ? createdMember.memberCode : undefined,
    });

    const token = generateToken(user._id);

    res.status(201).json({
      message: 'Account created successfully',
      token,
      emailSent: emailResult.sent,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        library: targetLibrary,
        member: createdMember,
      },
    });
  } catch (error) {
    res.status(500).json({ message: 'Registration failed', error: error.message });
  }
});

// @route   POST /api/auth/login
// @desc    Authenticate user (Staff or Student) and return JWT
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() })
      .select('+password')
      .populate('library');

    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    if (!user.isActive) {
      return res.status(403).json({ message: 'Your account has been deactivated. Contact your librarian.' });
    }

    let member = null;
    if (user.role === 'student') {
      member = await Member.findOne({ user: user._id, library: user.library._id });
    }

    const token = generateToken(user._id);

    res.json({
      message: 'Login successful',
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        library: user.library,
        member,
      },
    });
  } catch (error) {
    res.status(500).json({ message: 'Login failed', error: error.message });
  }
});

// @route   GET /api/auth/me
// @desc    Get currently logged in user profile
router.get('/me', protect, async (req, res) => {
  try {
    let member = null;
    if (req.user.role === 'student') {
      member = await Member.findOne({
        user: req.user._id,
        library: req.user.library._id || req.user.library,
      });
    }

    res.json({
      user: {
        _id: req.user._id,
        name: req.user.name,
        email: req.user.email,
        phone: req.user.phone,
        role: req.user.role,
        library: req.user.library,
        member,
      },
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch user profile', error: error.message });
  }
});

// @route   PUT /api/auth/profile
// @desc    Update own profile & optionally change password
router.put('/profile', protect, async (req, res) => {
  try {
    const { name, phone, currentPassword, newPassword, rollNumber, department } = req.body;
    const user = await User.findById(req.user._id).select('+password').populate('library');

    if (name) user.name = name.trim();
    if (phone !== undefined) user.phone = phone.trim();

    if (newPassword) {
      if (!currentPassword || !(await user.matchPassword(currentPassword))) {
        return res.status(400).json({ message: 'Current password is incorrect' });
      }
      if (newPassword.length < 6) {
        return res.status(400).json({ message: 'New password must be at least 6 characters' });
      }
      user.password = newPassword;
    }

    await user.save();

    let member = null;
    if (user.role === 'student') {
      member = await Member.findOne({ user: user._id, library: user.library._id });
      if (member) {
        member.name = user.name;
        member.phone = user.phone;
        if (rollNumber !== undefined) member.rollNumber = rollNumber.trim();
        if (department !== undefined) member.department = department.trim();
        await member.save();
      }
    }

    res.json({
      message: 'Profile updated successfully',
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        library: user.library,
        member,
      },
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to update profile', error: error.message });
  }
});

module.exports = router;
