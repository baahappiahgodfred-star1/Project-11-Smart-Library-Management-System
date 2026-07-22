import jwt from 'jsonwebtoken';
import User from '../models/User.js';

/** Sign a JWT for a user id. */
export function signToken(userId) {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

/**
 * Require a valid bearer token. Loads the user onto req.user so downstream
 * handlers never have to re-read the token.
 */
export async function protect(req, res, next) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Not authorised, no token provided' });
  }

  try {
    const { id } = jwt.verify(header.slice(7), process.env.JWT_SECRET);
    const user = await User.findById(id);

    if (!user) return res.status(401).json({ message: 'Not authorised, user no longer exists' });
    if (!user.active) return res.status(403).json({ message: 'This membership has been suspended' });

    req.user = user;
    next();
  } catch {
    return res.status(401).json({ message: 'Not authorised, token is invalid or expired' });
  }
}

/**
 * Gate a route to specific roles, e.g. requireRole('librarian', 'admin').
 * Must be used after protect().
 */
export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'You do not have permission to do that' });
    }
    next();
  };
}
