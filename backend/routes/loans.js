import { Router } from 'express';
import Book from '../models/Book.js';
import Loan from '../models/Loan.js';
import { protect, requireRole } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/error.js';

const router = Router();

const LOAN_PERIOD_DAYS = Number(process.env.LOAN_PERIOD_DAYS) || 14;
const MAX_ACTIVE_LOANS = Number(process.env.MAX_ACTIVE_LOANS) || 3;
const FINE_PER_DAY_PESEWAS = Number(process.env.FINE_PER_DAY_PESEWAS) || 50;

const addDays = (date, days) => new Date(date.getTime() + days * 86_400_000);

/**
 * GET /api/loans
 * Members see only their own loans. Staff can see everyone's and filter.
 * Query: ?status=active|returned|overdue&user=<id>
 */
router.get(
  '/',
  protect,
  asyncHandler(async (req, res) => {
    const { status, user } = req.query;
    const filter = {};

    // A member may never widen the query beyond themselves, whatever they send.
    if (req.user.isStaff()) {
      if (user) filter.user = user;
    } else {
      filter.user = req.user._id;
    }

    if (status === 'active' || status === 'returned') filter.status = status;
    if (status === 'overdue') {
      filter.status = 'active';
      filter.dueAt = { $lt: new Date() };
    }

    const loans = await Loan.find(filter)
      .populate('book', 'title author isbn coverUrl genre')
      .populate('user', 'name email membershipId')
      .sort({ borrowedAt: -1 });

    res.json({ loans });
  })
);

/**
 * POST /api/loans, borrow a book.
 * Body: { bookId, userId? }  (userId is staff-only, for issuing at the desk)
 */
router.post(
  '/',
  protect,
  asyncHandler(async (req, res) => {
    const { bookId } = req.body;
    if (!bookId) return res.status(400).json({ message: 'A bookId is required' });

    // Only staff may borrow on someone else's behalf.
    const borrowerId =
      req.user.isStaff() && req.body.userId ? req.body.userId : req.user._id;

    const activeCount = await Loan.countDocuments({ user: borrowerId, status: 'active' });
    if (activeCount >= MAX_ACTIVE_LOANS) {
      return res.status(409).json({
        message: `Borrowing limit reached, ${MAX_ACTIVE_LOANS} books at a time. Return one first.`,
      });
    }

    const alreadyOut = await Loan.findOne({ user: borrowerId, book: bookId, status: 'active' });
    if (alreadyOut) {
      return res.status(409).json({ message: 'That title is already on loan to this member' });
    }

    /**
     * Decrement and availability-check in ONE atomic operation. Doing
     * `find` then `save` would let two simultaneous requests both read
     * availableCopies === 1 and both succeed, lending a copy that does not exist.
     */
    const book = await Book.findOneAndUpdate(
      { _id: bookId, availableCopies: { $gt: 0 } },
      { $inc: { availableCopies: -1, timesBorrowed: 1 } },
      { new: true }
    );

    if (!book) {
      const exists = await Book.exists({ _id: bookId });
      return res
        .status(exists ? 409 : 404)
        .json({ message: exists ? 'No copies are available right now' : 'Book not found' });
    }

    try {
      const loan = await Loan.create({
        book: book._id,
        user: borrowerId,
        borrowedAt: new Date(),
        dueAt: addDays(new Date(), LOAN_PERIOD_DAYS),
      });

      await loan.populate('book', 'title author coverUrl');
      res.status(201).json({ loan });
    } catch (err) {
      // Put the copy back if the loan record could not be written.
      await Book.updateOne({ _id: book._id }, { $inc: { availableCopies: 1, timesBorrowed: -1 } });
      throw err;
    }
  })
);

/** PATCH /api/loans/:id/return, return a book and settle any fine. */
router.patch(
  '/:id/return',
  protect,
  asyncHandler(async (req, res) => {
    const loan = await Loan.findById(req.params.id);
    if (!loan) return res.status(404).json({ message: 'Loan not found' });
    if (loan.status === 'returned') {
      return res.status(409).json({ message: 'That loan has already been returned' });
    }

    // Members can only return their own loans.
    if (!req.user.isStaff() && !loan.user.equals(req.user._id)) {
      return res.status(403).json({ message: 'That is not your loan' });
    }

    const now = new Date();
    const daysLate = now > loan.dueAt ? Math.floor((now - loan.dueAt) / 86_400_000) : 0;

    loan.returnedAt = now;
    loan.status = 'returned';
    loan.finePesewas = daysLate * FINE_PER_DAY_PESEWAS;
    await loan.save();

    await Book.updateOne({ _id: loan.book }, { $inc: { availableCopies: 1 } });

    res.json({
      loan,
      daysLate,
      fine: (loan.finePesewas / 100).toFixed(2),
      message: daysLate
        ? `Returned ${daysLate} day${daysLate === 1 ? '' : 's'} late, fine GH₵ ${(loan.finePesewas / 100).toFixed(2)}`
        : 'Returned on time, thank you',
    });
  })
);

/** PATCH /api/loans/:id/renew, extend a loan, twice at most, never once overdue. */
router.patch(
  '/:id/renew',
  protect,
  asyncHandler(async (req, res) => {
    const loan = await Loan.findById(req.params.id);
    if (!loan) return res.status(404).json({ message: 'Loan not found' });
    if (loan.status === 'returned') {
      return res.status(409).json({ message: 'That loan has already been returned' });
    }
    if (!req.user.isStaff() && !loan.user.equals(req.user._id)) {
      return res.status(403).json({ message: 'That is not your loan' });
    }
    if (loan.renewals >= 2) {
      return res.status(409).json({ message: 'This loan has already been renewed twice' });
    }
    if (loan.dueAt < new Date()) {
      return res
        .status(409)
        .json({ message: 'Overdue loans cannot be renewed, please return the book first' });
    }

    loan.dueAt = addDays(loan.dueAt, LOAN_PERIOD_DAYS);
    loan.renewals += 1;
    await loan.save();

    res.json({ loan, message: `Renewed until ${loan.dueAt.toDateString()}` });
  })
);

/** GET /api/loans/overdue, the desk's chase list. Staff only. */
router.get(
  '/overdue',
  protect,
  requireRole('librarian', 'admin'),
  asyncHandler(async (req, res) => {
    const loans = await Loan.find({ status: 'active', dueAt: { $lt: new Date() } })
      .populate('book', 'title author')
      .populate('user', 'name email membershipId phone')
      .sort({ dueAt: 1 });

    res.json({
      loans: loans.map((l) => ({
        ...l.toJSON(),
        estimatedFine: ((l.daysOverdue * FINE_PER_DAY_PESEWAS) / 100).toFixed(2),
      })),
    });
  })
);

export default router;
