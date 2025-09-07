import express from "express";
import morgan from "morgan";
import cors from "cors";
import dotenv from "dotenv";
import mongoose from "mongoose";

dotenv.config();
const app = express();
app.use(express.json({ limit: "2mb" }));
app.use(cors());
app.use(morgan("dev"));

const PORT = process.env.PORT || 3001;
const MONGO_URI = process.env.MONGO_URI || "mongodb://localhost:27017/notesdb";

await mongoose.connect(MONGO_URI);
console.log("Connected to MongoDB");

const NoteSchema = new mongoose.Schema({
  title: { type: String, required: true },
  content: { type: String, required: true },
  tags: { type: [String], default: [] },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
}, { versionKey: false });

NoteSchema.pre("save", function(next) {
  this.updatedAt = new Date();
  next();
});

const Note = mongoose.model("Note", NoteSchema);

app.get("/", async (_req, res) => {
  const notes = await Note.find().sort({ updatedAt: -1 }).limit(200);
  res.json(notes);
});

app.post("/", async (req, res) => {
  const { title, content, tags = [] } = req.body || {};
  if (!title || !content) return res.status(400).json({ error: "title and content required" });
  const note = await Note.create({ title, content, tags });
  res.status(201).json(note);
});

app.get("/:id", async (req, res) => {
  const note = await Note.findById(req.params.id);
  if (!note) return res.status(404).json({ error: "not found" });
  res.json(note);
});

app.put("/:id", async (req, res) => {
  const { title, content, tags } = req.body || {};
  const note = await Note.findByIdAndUpdate(
    req.params.id,
    { $set: { title, content, tags, updatedAt: new Date() } },
    { new: true }
  );
  if (!note) return res.status(404).json({ error: "not found" });
  res.json(note);
});

app.delete("/:id", async (req, res) => {
  const note = await Note.findByIdAndDelete(req.params.id);
  if (!note) return res.status(404).json({ error: "not found" });
  res.json({ ok: true });
});

app.listen(PORT, () => console.log(`notes-service on :${PORT}`));
