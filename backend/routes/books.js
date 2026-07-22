import { Router } from 'express';
import Book from '../models/Book.js';
import Loan from '../models/Loan.js';
import { protect, requireRole } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/error.js';

const router = Router();

/**
 * GET /api/books
 * Catalogue search. Public, you should be able to browse before you join.
 * Query: ?q=&genre=&available=true&sort=&page=&limit=
 */
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { q, genre, available, sort = 'title' } = req.query;
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(60, Math.max(1, Number(req.query.limit) || 12));

    const filter = {};

    // Regex rather than $text so partial words match as the user types.
    if (q?.trim()) {
      const rx = new RegExp(q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ title: rx }, { author: rx }, { isbn: rx }];
    }
    if (genre && genre !== 'all') filter.genre = genre;
    if (available === 'true') filter.availableCopies = { $gt: 0 };

    const sortMap = {
      title: { title: 1 },
      author: { author: 1 },
      newest: { createdAt: -1 },
      popular: { timesBorrowed: -1 },
    };

    const [books, total] = await Promise.all([
      Book.find(filter)
        .sort(sortMap[sort] || sortMap.title)
        .skip((page - 1) * limit)
        .limit(limit),
      Book.countDocuments(filter),
    ]);

    res.json({ books, total, page, pages: Math.ceil(total / limit) || 1 });
  })
);

/** GET /api/books/genres, drives the filter dropdown. */
router.get(
  '/genres',
  asyncHandler(async (req, res) => {
    res.json({ genres: Book.schema.path('genre').enumValues });
  })
);

/** GET /api/books/:id, book detail, with who currently has it out (staff only see borrowers). */
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const book = await Book.findById(req.params.id);
    if (!book) return res.status(404).json({ message: 'Book not found' });

    const activeLoans = await Loan.countDocuments({ book: book._id, status: 'active' });
    res.json({ book, activeLoans });
  })
);

/** POST /api/books, add a title. Staff only. */
router.post(
  '/',
  protect,
  requireRole('librarian', 'admin'),
  asyncHandler(async (req, res) => {
    const total = Number(req.body.totalCopies) || 1;
    const book = await Book.create({ ...req.body, totalCopies: total, availableCopies: total });
    res.status(201).json({ book });
  })
);

/**
 * PUT /api/books/:id, edit a title. Staff only.
 *
 * Changing totalCopies has to shift availableCopies by the same delta, or the
 * shelf count silently drifts away from what is actually on loan.
 */
router.put(
  '/:id',
  protect,
  requireRole('librarian', 'admin'),
  asyncHandler(async (req, res) => {
    const book = await Book.findById(req.params.id);
    if (!book) return res.status(404).json({ message: 'Book not found' });

    const { totalCopies, availableCopies, timesBorrowed, ...safe } = req.body;
    Object.assign(book, safe);

    if (totalCopies !== undefined) {
      const next = Number(totalCopies);
      const onLoan = book.totalCopies - book.availableCopies;
      if (next < onLoan) {
        return res.status(400).json({
          message: `Cannot reduce to ${next} copies, ${onLoan} are currently on loan`,
        });
      }
      book.totalCopies = next;
      book.availableCopies = next - onLoan;
    }

    await book.save();
    res.json({ book });
  })
);

/** DELETE /api/books/:id, refuses while copies are still out. Staff only. */
router.delete(
  '/:id',
  protect,
  requireRole('librarian', 'admin'),
  asyncHandler(async (req, res) => {
    const active = await Loan.countDocuments({ book: req.params.id, status: 'active' });
    if (active > 0) {
      return res
        .status(409)
        .json({ message: `Cannot remove, ${active} cop${active === 1 ? 'y is' : 'ies are'} still on loan` });
    }

    const book = await Book.findByIdAndDelete(req.params.id);
    if (!book) return res.status(404).json({ message: 'Book not found' });

    res.json({ message: `"${book.title}" removed from the catalogue` });
  })
);

export default router;
