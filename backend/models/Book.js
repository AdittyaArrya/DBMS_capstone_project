const mongoose = require('mongoose');

const bookSchema = new mongoose.Schema(
  {
    library: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Library',
      required: true,
    },
    title: {
      type: String,
      required: [true, 'Book title is required'],
      trim: true,
    },
    author: {
      type: String,
      required: [true, 'Author name is required'],
      trim: true,
    },
    isbn: {
      type: String,
      required: [true, 'ISBN is required'],
      trim: true,
    },
    category: {
      type: String,
      default: 'General',
      trim: true,
    },
    publisher: {
      type: String,
      default: '',
      trim: true,
    },
    publishedYear: {
      type: Number,
      default: new Date().getFullYear(),
    },
    totalCopies: {
      type: Number,
      required: true,
      default: 1,
      min: [1, 'Total copies must be at least 1'],
    },
    availableCopies: {
      type: Number,
      required: true,
      default: 1,
      min: [0, 'Available copies cannot be negative'],
    },
    shelfLocation: {
      type: String,
      default: 'A-01',
      trim: true,
    },
    description: {
      type: String,
      default: '',
      trim: true,
    },
    addedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true }
);

bookSchema.index({ library: 1, isbn: 1 }, { unique: true });

module.exports = mongoose.model('Book', bookSchema);
