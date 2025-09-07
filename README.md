# AI-Powered Intelligent Notes (Microservices + Docker)

A production-ready starter for an AI notes app built with:
- **React (Vite)** frontend
- **Node.js + Express** backend microservices
- **MongoDB** for persistence
- **API Gateway** for a single entrypoint
- **AI Service** that integrates OpenAI GPT APIs (optional) and a local fallback summarizer
- **Docker + docker-compose** for one-command deployment

## Services
- `gateway` — API gateway and auth, forwards to other services.
- `notes-service` — CRUD for notes, MongoDB + Mongoose.
- `ai-service` — Summarization / note generation via OpenAI (if `OPENAI_API_KEY` is set) or a local extractive fallback.
- `client` — React app (Vite) UI.

## One-time setup (dev, non-Docker)
1. Install **Node 18+** and **pnpm** or **npm**.
2. Start MongoDB locally or via Docker: `docker run -p 27017:27017 -d --name notes-mongo mongo:7`
3. Copy env examples and set variables:
   ```bash
   cp services/gateway/.env.example services/gateway/.env
   cp services/notes-service/.env.example services/notes-service/.env
   cp services/ai-service/.env.example services/ai-service/.env
   cp client/.env.example client/.env
   # Edit the files accordingly
   ```
4. Install deps:
   ```bash
   npm -C services/gateway i
   npm -C services/notes-service i
   npm -C services/ai-service i
   npm -C client i
   ```
5. Run services (in separate terminals):
   ```bash
   npm -C services/gateway run dev
   npm -C services/notes-service run dev
   npm -C services/ai-service run dev
   npm -C client run dev
   ```

## Run everything with Docker
```bash
docker compose up --build
```
Then open http://localhost:5173

## Environment Variables
See each service's `.env.example` for all options. The main ones:
- `MONGO_URI` — MongoDB connection (e.g., `mongodb://mongo:27017/notesdb` in Docker).
- `JWT_SECRET` — Secret for signing tokens.
- `OPENAI_API_KEY` — Optional. Enables GPT summarization in `ai-service`.
- `GATEWAY_URL` — Client’s API base (default `http://localhost:8080`).

## Quick API test
```bash
# Create a note
curl -X POST http://localhost:8080/api/notes   -H "Content-Type: application/json"   -d '{"title":"Sample","content":"Deep learning notes..."}'

# Summarize text
curl -X POST http://localhost:8080/api/ai/summarize   -H "Content-Type: application/json"   -d '{"text":"Convolutional neural networks are ..."}'
```

## Tech Notes
- Local summarizer uses a simple TextRank-style scoring (no external models), so it works offline.
- When `OPENAI_API_KEY` is set, `ai-service` will prefer OpenAI’s GPT for better results.
- Clean, typed-ish JS with JSDoc. Easy to migrate to TypeScript.
