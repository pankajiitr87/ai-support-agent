import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { HttpError } from '../middleware/errorHandler.js';
import { setAuthCookie, clearAuthCookie } from '../middleware/auth.js';
import { signupSchema, loginSchema } from '../validators/schemas.js';

const SALT_ROUNDS = 12;

// A valid bcrypt hash used to keep login timing the same whether or not the email exists.
const DUMMY_HASH = bcrypt.hashSync('timing-safe-dummy-password', SALT_ROUNDS);

export async function signup(req, res) {
  const { name, email, password } = signupSchema.parse(req.body);

  if (await User.exists({ email })) {
    throw new HttpError(409, 'An account with this email already exists');
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  let user;
  try {
    user = await User.create({ name, email, passwordHash });
  } catch (err) {
    // Two signups racing on the same email: the unique index catches it.
    if (err.code === 11000) throw new HttpError(409, 'An account with this email already exists');
    throw err;
  }

  setAuthCookie(res, user._id.toString());
  res.status(201).json({ user: user.toPublic() });
}

export async function login(req, res) {
  const { email, password } = loginSchema.parse(req.body);

  const user = await User.findOne({ email }).select('+passwordHash');
  const ok = await bcrypt.compare(password, user?.passwordHash || DUMMY_HASH);

  // Same message for unknown email and wrong password: don't reveal which accounts exist.
  if (!user || !ok) throw new HttpError(401, 'Invalid email or password');

  setAuthCookie(res, user._id.toString());
  res.json({ user: user.toPublic() });
}

export function logout(req, res) {
  clearAuthCookie(res);
  res.json({ message: 'Logged out' });
}

// Lets the client restore the session after a page refresh.
export async function me(req, res) {
  const user = await User.findById(req.userId);
  if (!user) {
    clearAuthCookie(res);
    throw new HttpError(401, 'Account not found');
  }
  res.json({ user: user.toPublic() });
}
