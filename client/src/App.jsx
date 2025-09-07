import React, { useEffect, useState } from 'react';
import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_GATEWAY_URL || 'http://localhost:8080'
});

export default function App() {
  const [notes, setNotes] = useState([]);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [summary, setSummary] = useState('');
  const [loading, setLoading] = useState(false);

  async function load() {
    const res = await api.get('/api/notes');
    setNotes(res.data);
  }
  useEffect(() => { load(); }, []);

  async function addNote() {
    if (!title.trim() || !content.trim()) return;
    await api.post('/api/notes', { title, content });
    setTitle(''); setContent('');
    await load();
  }

  async function summarize() {
    setLoading(true);
    try {
      const res = await api.post('/api/ai/summarize', { text: content });
      setSummary(res.data.result);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ fontFamily: 'Inter, system-ui, Arial', padding: 24, maxWidth: 900, margin: '0 auto' }}>
      <h1>AI-Powered Intelligent Notes</h1>
      <p style={{ opacity: 0.8 }}>Create notes and generate summaries using GPT (if configured) or a local fallback.</p>

      <div style={{ display: 'grid', gap: 12, gridTemplateColumns: '1fr 1fr' }}>
        <div>
          <label>Title</label>
          <input value={title} onChange={e => setTitle(e.target.value)} style={{ width: '100%', padding: 8 }} />
          <label style={{ marginTop: 8, display: 'block' }}>Content</label>
          <textarea value={content} onChange={e => setContent(e.target.value)} rows={12} style={{ width: '100%', padding: 8 }} />
          <div style={{ marginTop: 8, display: 'flex', gap: 8 }}>
            <button onClick={addNote}>Save Note</button>
            <button onClick={summarize} disabled={loading}>{loading ? 'Summarizing...' : 'Summarize'}</button>
          </div>
          {summary && (
            <div style={{ marginTop: 12, padding: 12, border: '1px solid #ddd', borderRadius: 8 }}>
              <h3>Summary</h3>
              <pre style={{ whiteSpace: 'pre-wrap' }}>{summary}</pre>
            </div>
          )}
        </div>
        <div>
          <h3>Notes</h3>
          <ul style={{ listStyle: 'none', padding: 0, display: 'grid', gap: 8 }}>
            {notes.map(n => (
              <li key={n._id} style={{ border: '1px solid #eee', borderRadius: 8, padding: 12 }}>
                <strong>{n.title}</strong>
                <p style={{ whiteSpace: 'pre-wrap' }}>{n.content}</p>
                {!!(n.tags || []).length && <small>Tags: {(n.tags||[]).join(', ')}</small>}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
