import { Router } from 'express';
import User from '../models/User.js';
import Loan from '../models/Loan.js';
import { protect, requireRole } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/error.js';
import { publicUser } from './auth.js';

const router = Router();

// Everything in this file is staff-only.
router.use(protect, requireRole('librarian', 'admin'));

/** GET /api/members?q=&role=&active=, member directory with live loan counts. */
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { q, role, active } = req.query;
    const filter = {};

    if (q?.trim()) {
      const rx = new RegExp(q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ name: rx }, { email: rx }, { membershipId: rx }];
    }
    if (role && role !== 'all') filter.role = role;
    if (active === 'true' || active === 'false') filter.active = active === 'true';

    const users = await User.find(filter).sort({ createdAt: -1 });

    // One aggregate instead of a findOne per member, otherwise the directory
    // fires N+1 queries as soon as the library has real membership numbers.
    const counts = await Loan.aggregate([
      { $match: { status: 'active' } },
      { $group: { _id: '$user', count: { $sum: 1 } } },
    ]);
    const byUser = new Map(counts.map((c) => [String(c._id), c.count]));

    res.json({
      members: users.map((u) => ({
        ...publicUser(u),
        activeLoans: byUser.get(String(u._id)) || 0,
      })),
    });
  })
);

/** GET /api/members/:id, one member plus their full borrowing history. */
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'Member not found' });

    const loans = await Loan.find({ user: user._id })
      .populate('book', 'title author coverUrl')
      .sort({ borrowedAt: -1 });

    const totalFinePesewas = loans.reduce((sum, l) => sum + l.finePesewas, 0);

    res.json({
      member: publicUser(user),
      loans,
      summary: {
        totalBorrowed: loans.length,
        currentlyOut: loans.filter((l) => l.status === 'active').length,
        overdue: loans.filter((l) => l.isOverdue).length,
        finesOwed: (totalFinePesewas / 100).toFixed(2),
      },
    });
  })
);

/** PATCH /api/members/:id, suspend/reinstate, or change role (admin only for role). */
router.patch(
  '/:id',
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'Member not found' });

    if (req.body.active !== undefined) {
      // Suspending someone holding books would strand those copies.
      if (req.body.active === false) {
        const out = await Loan.countDocuments({ user: user._id, status: 'active' });
        if (out > 0) {
          return res
            .status(409)
            .json({ message: `Cannot suspend, this member still has ${out} book(s) on loan` });
        }
      }
      user.active = Boolean(req.body.active);
    }

    if (req.body.role !== undefined) {
      if (req.user.role !== 'admin') {
        return res.status(403).json({ message: 'Only an admin can change roles' });
      }
      if (String(user._id) === String(req.user._id)) {
        return res.status(409).json({ message: 'You cannot change your own role' });
      }
      user.role = req.body.role;
    }

    if (req.body.phone !== undefined) user.phone = req.body.phone;

    await user.save();
    res.json({ member: publicUser(user) });
  })
);

export default router;
