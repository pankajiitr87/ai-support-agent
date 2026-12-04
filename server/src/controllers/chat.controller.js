import { Conversation } from '../models/Conversation.js';
import { Message } from '../models/Message.js';
import { HttpError } from '../middleware/errorHandler.js';
import { sendMessageSchema } from '../validators/schemas.js';
import { generateReply } from '../services/ai.service.js';
import { env } from '../config/env.js';

const toTitle = (text) => {
  const clean = text.replace(/\s+/g, ' ').trim();
  return clean.length > 60 ? `${clean.slice(0, 57)}...` : clean;
};

const toMessageDTO = (m) => ({
  id: m._id.toString(),
  role: m.role,
  content: m.content,
  createdAt: m.createdAt,
});

const toConversationDTO = (c) => ({
  id: c._id.toString(),
  title: c.title,
  createdAt: c.createdAt,
  updatedAt: c.updatedAt,
});

// Every lookup is filtered by userId, so a user can never touch another user's chats.
async function findOwnConversation(conversationId, userId) {
  const conversation = await Conversation.findOne({ _id: conversationId, userId });
  if (!conversation) throw new HttpError(404, 'Conversation not found');
  return conversation;
}

/**
 * POST /api/chat/send  { message, conversationId? }
 * Omit conversationId to start a new conversation.
 * The AI is called before anything is saved, so a failed AI call leaves no half-written data.
 */
export async function sendMessage(req, res) {
  const { message, conversationId } = sendMessageSchema.parse(req.body);
  const userId = req.userId;

  let conversation = null;
  let context = [];

  if (conversationId) {
    conversation = await findOwnConversation(conversationId, userId);
    const recent = await Message.find({ conversationId: conversation._id })
      .sort({ createdAt: -1 })
      .limit(env.CHAT_CONTEXT_MESSAGES)
      .lean();
    context = recent.reverse().map(({ role, content }) => ({ role, content }));
  }

  const reply = await generateReply([...context, { role: 'user', content: message }]);

  if (!conversation) {
    conversation = await Conversation.create({ userId, title: toTitle(message) });
  }

  const now = Date.now();
  const [userMsg, assistantMsg] = await Message.insertMany([
    { conversationId: conversation._id, userId, role: 'user', content: message, createdAt: new Date(now) },
    // +1ms keeps ordering stable when sorting by createdAt.
    { conversationId: conversation._id, userId, role: 'assistant', content: reply, createdAt: new Date(now + 1) },
  ]);

  // Bump updatedAt so this conversation moves to the top of the sidebar.
  conversation.updatedAt = new Date();
  await conversation.save();

  res.json({
    conversation: toConversationDTO(conversation),
    userMessage: toMessageDTO(userMsg),
    reply: toMessageDTO(assistantMsg),
  });
}

/** GET /api/chat/history → the user's conversations, newest first */
export async function listConversations(req, res) {
  const conversations = await Conversation.find({ userId: req.userId })
    .sort({ updatedAt: -1 })
    .limit(100)
    .lean();
  res.json({ conversations: conversations.map(toConversationDTO) });
}

/** GET /api/chat/history/:id → all messages in one conversation */
export async function getConversation(req, res) {
  const conversation = await findOwnConversation(req.params.id, req.userId);
  const messages = await Message.find({ conversationId: conversation._id })
    .sort({ createdAt: 1 })
    .lean();
  res.json({
    conversation: toConversationDTO(conversation),
    messages: messages.map(toMessageDTO),
  });
}

/** DELETE /api/chat/history/:id */
export async function deleteConversation(req, res) {
  const conversation = await findOwnConversation(req.params.id, req.userId);
  await Message.deleteMany({ conversationId: conversation._id });
  await conversation.deleteOne();
  res.status(204).end();
}
