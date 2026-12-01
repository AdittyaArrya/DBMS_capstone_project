const mongoose = require('mongoose');

const librarySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Library name is required'],
      trim: true,
    },
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    city: {
      type: String,
      default: 'Gurugram, Haryana',
      trim: true,
    },
    address: {
      type: String,
      default: '',
      trim: true,
    },
    phone: {
      type: String,
      default: '',
      trim: true,
    },
    email: {
      type: String,
      default: '',
      trim: true,
      lowercase: true,
    },
    description: {
      type: String,
      default: 'Centralized digital library and book circulation hub.',
      trim: true,
    },
    finePerDay: {
      type: Number,
      default: 5,
      min: 0,
    },
    maxBooksPerMember: {
      type: Number,
      default: 5,
      min: 1,
    },
    loanDurationDays: {
      type: Number,
      default: 14,
      min: 1,
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Library', librarySchema);
