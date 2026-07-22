import mongoose from 'mongoose';

const loanSchema = new mongoose.Schema(
  {
    book: { type: mongoose.Schema.Types.ObjectId, ref: 'Book', required: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },

    borrowedAt: { type: Date, default: Date.now },
    dueAt: { type: Date, required: true },
    returnedAt: { type: Date, default: null },

    /**
     * Only 'active' and 'returned' are ever stored. "Overdue" is not a stored
     * state because it changes with the clock, not with a user action, it is
     * derived from dueAt on read. Storing it would mean a nightly job just to
     * keep rows honest.
     */
    status: { type: String, enum: ['active', 'returned'], default: 'active', index: true },

    renewals: { type: Number, default: 0, min: 0, max: 2 },
    /** Fine in pesewas (minor units) so money is never a float. */
    finePesewas: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

/** True when the loan is still out and the due date has passed. */
loanSchema.virtual('isOverdue').get(function isOverdue() {
  return this.status === 'active' && this.dueAt < new Date();
});

/** Whole days past the due date; 0 if not overdue. */
loanSchema.virtual('daysOverdue').get(function daysOverdue() {
  const end = this.returnedAt ?? new Date();
  if (end <= this.dueAt) return 0;
  return Math.floor((end - this.dueAt) / 86_400_000);
});

loanSchema.set('toJSON', { virtuals: true });
loanSchema.set('toObject', { virtuals: true });

// A member cannot hold two active loans of the same title.
loanSchema.index(
  { user: 1, book: 1, status: 1 },
  { unique: true, partialFilterExpression: { status: 'active' } }
);

export default mongoose.model('Loan', loanSchema);
