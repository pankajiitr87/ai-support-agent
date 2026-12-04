# AI Customer Support Agent

A full-stack chat app: users sign up, chat with an AI support assistant, and revisit past conversations.

**Stack:** React (Vite) · Node.js + Express · MongoDB · JWT + bcrypt · OpenRouter · Docker

**Live demo:** https://ai-support-agent-theta-neon.vercel.app
(The API runs on a free Render instance that sleeps when idle, so the first request can take about a minute.)

## Features

- Signup, login and logout with JWT in an httpOnly cookie; passwords hashed with bcrypt
- Protected API routes and protected client routes
- Chat with an AI assistant, with recent messages sent as context
- Answers policy questions from a small **sample FAQ** (invented data in [server/src/config/faq.js](server/src/config/faq.js))
- Chat history stored per user, with a sidebar to reopen or delete conversations
- Typing indicator, rate limiting, and dev/prod environment switching

## Project structure

```
client/              React app (Vite), served by nginx in Docker
server/              Express API
docker-compose.yml   MongoDB + API + client
```

## Quick start with Docker

```bash
docker compose up --build
```

Open <http://localhost:8080>. With no configuration this uses a local MongoDB container and **mock AI replies**.

For real AI replies, copy `.env.example` to `.env`, then set:

```
AI_PROVIDER=openrouter
OPENROUTER_API_KEY=your-key
JWT_SECRET=a-long-random-string
```

## Local development without Docker

Requires Node.js 20.19+ or 22.12+. Use two terminals.

**Terminal 1: API**

```bash
cd server
npm install
npm run dev:memory     # temporary in-memory database, nothing else to set up
```

The first run downloads a MongoDB binary, so it takes a while. Data is lost when you stop it.
To keep data, copy `server/.env.example` to `server/.env`, set `MONGODB_URI` (Atlas or a local MongoDB)
and `JWT_SECRET`, then run `npm run dev` instead.

**Terminal 2: client**

```bash
cd client
npm install
npm run dev            # http://localhost:5173
```

## Configuration

| File | Used by |
|---|---|
| `.env.example` | docker compose |
| `server/.env.example` | API run directly. Loads `.env.<NODE_ENV>`, then `.env` |
| `client/.env.example` | Vite. Loads `.env`, plus `.env.development` or `.env.production` |

Real environment variables take priority over env files. Never commit a `.env` file.

## API

See [server/README.md](server/README.md) for all endpoints. The main ones are
`/api/auth/signup`, `/api/auth/login`, `/api/chat/send` and `/api/chat/history`.

## Tests

```bash
cd server
npm test
```

Covers authentication, protected routes, the chat flow, isolation between users and rate limiting,
using an in-memory MongoDB and mock AI.

## Deployment (MongoDB Atlas + Render + Vercel)

1. **Atlas:** create a free cluster and a database user, allow network access from your host, and copy the connection string.
2. **Render (API):** new Web Service with root directory `server`, build command `npm ci --omit=dev`, start command `npm start`.
   Set `MONGODB_URI`, `JWT_SECRET`, `AI_PROVIDER=openrouter`, `OPENROUTER_API_KEY` and `APP_URL`.
3. **Vercel (client):** import the repository with root directory `client`. [client/vercel.json](client/vercel.json)
   forwards `/api` to the Render service; if you deploy your own API, change the URL in that file.

4. Set `CLIENT_ORIGINS` and `APP_URL` on Render to the Vercel URL.

The rewrite keeps the app and API on one origin, so the auth cookie stays first-party.

## Security notes

- The token is never readable by page JavaScript (httpOnly cookie, `SameSite=Lax`).
- Every conversation query is filtered by the signed-in user's id.
- Rate limits: 10 failed login/signup attempts per email per 15 minutes, and 20 chat messages per user per minute.
  Auth attempts are counted per email because the client IP is unreliable behind multiple proxies. Trade-offs: someone
  can temporarily lock out another person's email, and trying one password across many emails is not limited.
- Input is validated with zod. AI replies are rendered as Markdown with raw HTML and images disabled.
