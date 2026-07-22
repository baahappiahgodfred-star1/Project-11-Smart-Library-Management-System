import mongoose from 'mongoose';

const bookSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 200 },
    author: { type: String, required: true, trim: true, maxlength: 160 },
    isbn: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      match: [/^[\d-]{10,17}$/, 'ISBN should be 10-17 digits and dashes'],
    },
    genre: {
      type: String,
      required: true,
      enum: [
        'Fiction',
        'Non-fiction',
        'Technology',
        'Security',
        'Business',
        'Science',
        'History',
        'Biography',
        'Reference',
      ],
      index: true,
    },
    description: { type: String, default: '', maxlength: 2000 },
    publishedYear: { type: Number, min: 1450, max: new Date().getFullYear() + 1 },
    publisher: { type: String, trim: true, default: '' },
    shelf: { type: String, trim: true, default: '' },
    coverUrl: { type: String, default: '' },

    totalCopies: { type: Number, required: true, min: 0, default: 1 },
    /**
     * Kept as a denormalised counter rather than recomputed from Loan documents
     * on every read. Borrow/return update it atomically (see routes/loans.js),
     * which is what keeps two people borrowing the last copy from both winning.
     */
    availableCopies: { type: Number, required: true, min: 0, default: 1 },

    timesBorrowed: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

// Text index powers the catalogue search box.
bookSchema.index({ title: 'text', author: 'text', description: 'text' });

bookSchema.virtual('isAvailable').get(function isAvailable() {
  return this.availableCopies > 0;
});

bookSchema.set('toJSON', { virtuals: true });
bookSchema.set('toObject', { virtuals: true });

export default mongoose.model('Book', bookSchema);
