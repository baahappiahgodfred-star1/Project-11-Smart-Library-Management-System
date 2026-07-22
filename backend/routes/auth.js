import { Router } from 'express';
import User from '../models/User.js';
import { signToken, protect } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/error.js';

const router = Router();

/** Shape a user document for the client, never leaks the password hash. */
const publicUser = (u) => ({
  id: u._id,
  name: u.name,
  email: u.email,
  role: u.role,
  membershipId: u.membershipId,
  phone: u.phone,
  active: u.active,
  joinedAt: u.joinedAt,
});

// POST /api/auth/register, self-service member sign-up.
router.post(
  '/register',
  asyncHandler(async (req, res) => {
    const { name, email, password, phone } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email and password are all required' });
    }

    if (await User.findOne({ email: email.toLowerCase() })) {
      return res.status(409).json({ message: 'An account with that email already exists' });
    }

    // Role is deliberately NOT taken from the request body, otherwise anyone
    // could register themselves as a librarian. Staff are promoted by an admin.
    const user = await User.create({ name, email, password, phone, role: 'member' });

    res.status(201).json({ token: signToken(user._id), user: publicUser(user) });
  })
);

// POST /api/auth/login
router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');

    // Same message for "no such user" and "wrong password" so the endpoint
    // cannot be used to discover which emails are registered.
    if (!user || !(await user.matchesPassword(password))) {
      return res.status(401).json({ message: 'Incorrect email or password' });
    }

    if (!user.active) {
      return res.status(403).json({ message: 'This membership has been suspended' });
    }

    res.json({ token: signToken(user._id), user: publicUser(user) });
  })
);

// GET /api/auth/me, used by the React app on boot to restore a session.
router.get('/me', protect, (req, res) => res.json({ user: publicUser(req.user) }));

export { publicUser };
export default router;
