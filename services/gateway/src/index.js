import express from "express";
import morgan from "morgan";
import cors from "cors";
import dotenv from "dotenv";
import { createProxyMiddleware } from "http-proxy-middleware";
import rateLimit from "express-rate-limit";
import jwt from "jsonwebtoken";

dotenv.config();
const app = express();
app.use(express.json({ limit: "1mb" }));
app.use(cors());
app.use(morgan("dev"))

const PORT = process.env.PORT || 8080;
const NOTES_SERVICE_URL = process.env.NOTES_SERVICE_URL || "http://localhost:3001";
const AI_SERVICE_URL = process.env.AI_SERVICE_URL || "http://localhost:3002";
const JWT_SECRET = process.env.JWT_SECRET || "changeme";

app.post("/api/auth/token", (req, res) => {
  const { username = "user" } = req.body || {};
  const token = jwt.sign({ sub: username }, JWT_SECRET, { expiresIn: "7d" });
  res.json({ token });
});

app.use((req, _res, next) => {
  const auth = req.headers.authorization || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : null;
  if (token) {
    try { req.user = jwt.verify(token, JWT_SECRET); } catch {}
  }
  next();
});

app.use("/api/", rateLimit({ windowMs: 60_000, max: 120 }));

app.use(
  "/api/notes",
  createProxyMiddleware({
    target: NOTES_SERVICE_URL,
    changeOrigin: true,
    pathRewrite: { "^/api/notes": "" }
  })
);

app.use(
  "/api/ai",
  createProxyMiddleware({
    target: AI_SERVICE_URL,
    changeOrigin: true,
    pathRewrite: { "^/api/ai": "" }
  })
);

app.get("/health", (_req, res) => res.json({ ok: true }));

app.listen(PORT, () => {
  console.log(`Gateway running at http://localhost:${PORT}`);
});
