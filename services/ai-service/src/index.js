import express from "express";
import morgan from "morgan";
import cors from "cors";
import dotenv from "dotenv";

// Local summarizer deps
import wl from "wink-nlp-utils";

dotenv.config();
const app = express();
app.use(express.json({ limit: "1mb" }));
app.use(cors());
app.use(morgan("dev"));

const PORT = process.env.PORT || 3002;
const OPENAI_API_KEY = process.env.OPENAI_API_KEY || "";
const MODEL = process.env.MODEL || "gpt-4o-mini";
const MAX_TOKENS = Number(process.env.MAX_TOKENS || 400);
const TEMPERATURE = Number(process.env.TEMPERATURE || 0.3);

// Helper: local extractive summarizer (TextRank-ish)
function localSummarize(text, maxSentences = 5) {
  const sentences = wl.string.sentences(text);
  const norm = wl.string.removePunctuations(wl.string.lowerCase(text));
  const tokens = wl.string.tokens(norm, true);
  const stopWords = new Set(wl.stopWords.english);
  const freq = new Map();
  for (const t of tokens) {
    if (!stopWords.has(t) && /^[a-z0-9]+$/.test(t)) {
      freq.set(t, (freq.get(t) || 0) + 1);
    }
  }
  const sents = sentences.map((s) => {
    const stoks = wl.string.tokens(wl.string.lowerCase(wl.string.removePunctuations(s)), true);
    let score = 0;
    for (const t of stoks) if (freq.has(t)) score += freq.get(t);
    return { s, score };
  });
  sents.sort((a, b) => b.score - a.score);
  const picked = sents.slice(0, Math.min(maxSentences, sents.length)).map(x => x.s.trim());
  // Preserve original order among picked
  const order = sentences.map(s => s.trim());
  picked.sort((a, b) => order.indexOf(a) - order.indexOf(b));
  return picked.join(" ");
}

// Optional: OpenAI client (lazy import to avoid error if key missing)
async function gptSummarize(text) {
  const { OpenAI } = await import("openai");
  const client = new OpenAI({ apiKey: OPENAI_API_KEY });
  const prompt = `Summarize the following academic content into concise, well-structured study notes.
- Use bullet points
- Keep key formulas/terms
- Use simple language

TEXT:
<<<START>>>
${text}
<<<END>>>`;
  const resp = await client.chat.completions.create({
    model: MODEL,
    messages: [{ role: "user", content: prompt }],
    max_tokens: MAX_TOKENS,
    temperature: TEMPERATURE
  });
  return resp.choices[0].message.content.trim();
}

app.post("/summarize", async (req, res) => {
  try {
    const { text, maxSentences = 6 } = req.body || {};
    if (!text || !text.trim()) return res.status(400).json({ error: "text required" });
    if (OPENAI_API_KEY) {
      const out = await gptSummarize(text);
      return res.json({ provider: "openai", result: out });
    } else {
      const out = localSummarize(text, maxSentences);
      return res.json({ provider: "local", result: out });
    }
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "failed to summarize" });
  }
});

app.post("/generate-outline", async (req, res) => {
  try {
    const { topic } = req.body || {};
    if (!topic) return res.status(400).json({ error: "topic required" });
    if (OPENAI_API_KEY) {
      const { OpenAI } = await import("openai");
      const client = new OpenAI({ apiKey: OPENAI_API_KEY });
      const prompt = `Create a concise study outline for the topic: "${topic}". Use numbered sections and bullet points.`;
      const resp = await client.chat.completions.create({
        model: MODEL,
        messages: [{ role: "user", content: prompt }],
        max_tokens: 300,
        temperature: 0.4
      });
      return res.json({ provider: "openai", result: resp.choices[0].message.content.trim() });
    } else {
      const result = [
        "1. " + topic,
        "   - Definitions",
        "   - Key concepts",
        "   - Examples",
        "2. Applications",
        "   - Case studies",
        "   - Common pitfalls",
        "3. Summary",
        "   - Quick recap"
      ].join("\\n");
      return res.json({ provider: "local", result });
    }
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "failed to generate outline" });
  }
});

app.get("/health", (_req, res) => res.json({ ok: true }));

app.listen(PORT, () => console.log(`ai-service on :${PORT}`));
