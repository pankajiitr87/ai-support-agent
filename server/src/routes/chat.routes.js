import { Router } from 'express';
import {
  sendMessage,
  listConversations,
  getConversation,
  deleteConversation,
} from '../controllers/chat.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { chatLimiter } from '../middleware/rateLimit.js';

const router = Router();

router.use(requireAuth);

router.post('/send', chatLimiter, sendMessage);
router.get('/history', listConversations);
router.get('/history/:id', getConversation);
router.delete('/history/:id', deleteConversation);

export default router;
