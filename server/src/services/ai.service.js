import { env } from '../config/env.js';
import { SAMPLE_FAQ } from '../config/faq.js';
import { HttpError } from '../middleware/errorHandler.js';

const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';

export function systemPrompt() {
  return [
    `You are a friendly, professional customer support assistant for ${env.APP_NAME}.`,
    'Help users with questions about their account, orders, billing, shipping, returns and general product issues.',
    'Guidelines:',
    '- Be concise: short paragraphs or a few bullet points.',
    '- Ask a clarifying question when the request is unclear.',
    '- Never invent order numbers, prices, policies or account details. If you do not know, say so and suggest contacting a human agent.',
    '- Answer policy questions only from the company FAQ below. You cannot look up individual orders or accounts.',
    '- Never ask for passwords or full card numbers.',
    '- If the user is frustrated, acknowledge it briefly before helping.',
    '',
    'Company FAQ:',
    ...SAMPLE_FAQ.map((entry) => `- ${entry}`),
  ].join('\n');
}

/**
 * Generates the assistant reply.
 * @param {{role: 'user'|'assistant', content: string}[]} history  oldest → newest, ending with the new user message
 * @returns {Promise<string>}
 */
export async function generateReply(history) {
  if (env.AI_PROVIDER === 'mock') return mockReply(history);
  return openRouterReply(history);
}

// Free models occasionally return no text (for example, a "reasoning" model that
// spends every token on thinking). One retry usually reaches a model that answers.
const AI_ATTEMPTS = 2;

async function openRouterReply(history) {
  if (!env.OPENROUTER_API_KEY) {
    throw new HttpError(503, 'The AI assistant is not configured. Please try again later.');
  }

  for (let attempt = 1; attempt <= AI_ATTEMPTS; attempt += 1) {
    const content = await requestCompletion(history);
    if (content) return content;
  }
  throw new HttpError(502, 'The assistant returned an empty reply. Please try again.');
}

// Resolves to the reply text, or '' if the model returned none.
async function requestCompletion(history) {
  let res;
  try {
    res = await fetch(OPENROUTER_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.OPENROUTER_API_KEY}`,
        'Content-Type': 'application/json',
        // Optional headers OpenRouter uses to attribute traffic to the app.
        'HTTP-Referer': env.APP_URL,
        'X-Title': env.APP_NAME,
      },
      body: JSON.stringify({
        model: env.OPENROUTER_MODEL,
        messages: [{ role: 'system', content: systemPrompt() }, ...history],
        max_tokens: env.AI_MAX_TOKENS,
        temperature: 0.4,
      }),
      signal: AbortSignal.timeout(env.AI_TIMEOUT_MS),
    });
  } catch (err) {
    if (err.name === 'TimeoutError' || err.name === 'AbortError') {
      throw new HttpError(504, 'The assistant took too long to respond. Please try again.');
    }
    console.error('[ai] network error:', err.message);
    throw new HttpError(502, 'Could not reach the AI service. Please try again.');
  }

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    console.error(`[ai] OpenRouter ${res.status}:`, body.slice(0, 500));
    if (res.status === 429) {
      throw new HttpError(503, 'The assistant is busy right now. Please try again in a minute.');
    }
    if (res.status === 401 || res.status === 403) {
      throw new HttpError(503, 'The AI assistant is not configured correctly.');
    }
    throw new HttpError(502, 'The AI service returned an error. Please try again.');
  }

  const data = await res.json();
  // OpenRouter can return 200 with an error object (e.g. upstream provider failure).
  if (data.error) {
    console.error('[ai] OpenRouter error payload:', data.error);
    throw new HttpError(502, 'The AI service returned an error. Please try again.');
  }

  const choice = data.choices?.[0];
  const content = choice?.message?.content?.trim() || '';
  if (!content) {
    console.warn(`[ai] empty reply from ${data.model} (finish_reason: ${choice?.finish_reason})`);
  }
  return content;
}

// Canned replies so the app runs end to end without an API key (local dev / tests).
function mockReply(history) {
  const last = history[history.length - 1]?.content || '';
  const text = last.toLowerCase();
  let reply;
  if (/refund|return/.test(text)) {
    reply = 'I can help with returns. Could you share your order number and the reason for the return?';
  } else if (/order|shipping|deliver|track/.test(text)) {
    reply = 'Happy to check on that. What is your order number?';
  } else if (/password|login|account/.test(text)) {
    reply = 'For account access issues, try "Forgot password" on the login page. If that does not work, I can connect you with a human agent.';
  } else {
    reply = `Thanks for reaching out to ${env.APP_NAME}! (mock mode) You said: "${last.slice(0, 200)}". How else can I help?`;
  }
  return new Promise((resolve) => setTimeout(() => resolve(reply), env.isTest ? 0 : 600));
}
