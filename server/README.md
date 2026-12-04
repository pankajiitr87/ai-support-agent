# Server (Express API)

```bash
cp .env.example .env      # fill in MONGODB_URI, JWT_SECRET, OPENROUTER_API_KEY
npm install
npm run dev               # http://localhost:5000/api/health
npm run dev:memory        # same, with a temporary in-memory database (no .env needed)
npm test                  # API tests on an in-memory MongoDB (AI mocked)
```

No OpenRouter key yet? Set `AI_PROVIDER=mock` to get canned replies.

## Endpoints (all under `/api`)

| Method | Route | Auth | Body / notes |
|---|---|---|---|
| POST | `/auth/signup` | – | `{ name?, email, password }` → sets httpOnly cookie |
| POST | `/auth/login` | – | `{ email, password }` → sets httpOnly cookie |
| POST | `/auth/logout` | – | clears cookie |
| GET | `/auth/me` | ✓ | current user (restores session on refresh) |
| POST | `/chat/send` | ✓ | `{ message, conversationId? }` → AI reply; omit id to start a new chat |
| GET | `/chat/history` | ✓ | user's conversations, newest first |
| GET | `/chat/history/:id` | ✓ | messages in one conversation |
| DELETE | `/chat/history/:id` | ✓ | delete a conversation |
| GET | `/health` | – | status, db, AI provider |

Routes are prefixed with `/api` so they don't clash with client routes like `/chat`.
Protected routes accept the cookie, or `Authorization: Bearer <token>` for curl/Postman.

## Quick curl check

```bash
curl -c c.txt -H "Content-Type: application/json" \
  -d '{"email":"a@b.com","password":"password123"}' localhost:5000/api/auth/signup
curl -b c.txt -H "Content-Type: application/json" \
  -d '{"message":"Where is my order?"}' localhost:5000/api/chat/send
curl -b c.txt localhost:5000/api/chat/history
```
