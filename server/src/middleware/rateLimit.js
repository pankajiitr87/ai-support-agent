import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';

const skip = () => !env.RATE_LIMIT_ENABLED;
const message = (text) => ({ error: text });

// Slows down password guessing: 10 attempts per IP per 15 minutes.
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip,
  skipSuccessfulRequests: true,
  message: message('Too many attempts. Please try again in a few minutes.'),
});

// Protects the AI quota: 20 messages per user per minute.
// Keyed by user id (runs after requireAuth), so users behind one IP don't block each other.
export const chatLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip,
  keyGenerator: (req) => req.userId,
  message: message('You are sending messages too quickly. Please wait a moment.'),
});
