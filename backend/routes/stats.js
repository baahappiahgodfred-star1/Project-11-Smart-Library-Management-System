import { Router } from 'express';
import Book from '../models/Book.js';
import User from '../models/User.js';
import Loan from '../models/Loan.js';
import { protect } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/error.js';

const router = Router();

/**
 * GET /api/stats/dashboard
 * Staff get the whole library. Members get their own numbers, so the same
 * dashboard component can serve both without leaking anything.
 */
router.get(
  '/dashboard',
  protect,
  asyncHandler(async (req, res) => {
    const now = new Date();

    if (!req.user.isStaff()) {
      const mine = await Loan.find({ user: req.user._id }).populate('book', 'title author dueAt');
      const active = mine.filter((l) => l.status === 'active');

      return res.json({
        scope: 'member',
        stats: {
          booksOut: active.length,
          overdue: active.filter((l) => l.dueAt < now).length,
          totalBorrowed: mine.length,
          finesOwed: (mine.reduce((s, l) => s + l.finePesewas, 0) / 100).toFixed(2),
        },
      });
    }

    const [titles, copies, members, activeLoans, overdue, popular, recent] = await Promise.all([
      Book.countDocuments(),
      Book.aggregate([
        { $group: { _id: null, total: { $sum: '$totalCopies' }, available: { $sum: '$availableCopies' } } },
      ]),
      User.countDocuments({ role: 'member', active: true }),
      Loan.countDocuments({ status: 'active' }),
      Loan.countDocuments({ status: 'active', dueAt: { $lt: now } }),
      Book.find().sort({ timesBorrowed: -1 }).limit(5).select('title author timesBorrowed'),
      Loan.find()
        .sort({ borrowedAt: -1 })
        .limit(6)
        .populate('book', 'title')
        .populate('user', 'name membershipId'),
    ]);

    const copyTotals = copies[0] || { total: 0, available: 0 };

    // Which genres are actually moving, rather than just which are stocked.
    const byGenre = await Book.aggregate([
      { $group: { _id: '$genre', titles: { $sum: 1 }, borrowed: { $sum: '$timesBorrowed' } } },
      { $sort: { borrowed: -1 } },
    ]);

    res.json({
      scope: 'staff',
      stats: {
        titles,
        totalCopies: copyTotals.total,
        availableCopies: copyTotals.available,
        onLoan: activeLoans,
        overdue,
        activeMembers: members,
        utilisation: copyTotals.total
          ? Math.round(((copyTotals.total - copyTotals.available) / copyTotals.total) * 100)
          : 0,
      },
      popular,
      byGenre,
      recent,
    });
  })
);

export default router;
