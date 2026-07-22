import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

/**
 * A User is also a library member, there is no separate members collection,
 * because every person the library knows about needs to be able to sign in.
 * The `role` field is what separates a borrower from staff.
 */
const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      maxlength: 120,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [8, 'Password must be at least 8 characters'],
      select: false, // never returned by a plain find()
    },
    role: {
      type: String,
      enum: ['member', 'librarian', 'admin'],
      default: 'member',
    },
    membershipId: {
      type: String,
      unique: true,
      index: true,
    },
    phone: { type: String, trim: true, default: '' },
    active: { type: Boolean, default: true },
    joinedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

/** Hash the password whenever it is set or changed, never store plain text. */
userSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

/** Give every member a readable membership number, e.g. SLM-2026-0007. */
userSchema.pre('save', async function assignMembershipId(next) {
  if (this.membershipId) return next();
  const year = new Date().getFullYear();
  const count = await this.constructor.countDocuments();
  this.membershipId = `SLM-${year}-${String(count + 1).padStart(4, '0')}`;
  next();
});

userSchema.methods.matchesPassword = function matchesPassword(candidate) {
  return bcrypt.compare(candidate, this.password);
};

userSchema.methods.isStaff = function isStaff() {
  return this.role === 'librarian' || this.role === 'admin';
};

export default mongoose.model('User', userSchema);
