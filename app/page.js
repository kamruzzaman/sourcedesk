'use client';
import { useState } from 'react';
import { samples } from '../lib/sample';
export default function Home() {
  const [documents, setDocuments] = useState(samples);
  const [question, setQuestion] = useState('When should a release be rolled back?');
  const [mode, setMode] = useState('demo');
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function upload(event) {
    const files = Array.from(event.target.files || []); event.target.value = '';
    if (files.some(f => f.size > 120000 || !/\.(txt|md)$/i.test(f.name))) { setError('Choose .txt or .md files smaller than 120 KB.'); return; }
    const incoming = await Promise.all(files.map(async f => ({ title: f.name.slice(0,120), text: await f.text() })));
    setDocuments(current => {
      const next = [...current, ...incoming];
      if (next.length > 8 || next.reduce((n, d) => n + d.text.length, 0) > 30000 || incoming.some(d => !d.text.trim())) { setError('Use up to 8 nonempty documents and 30,000 characters in total.'); return current; }
      return next;
    });
    setResult(null);
  }
  async function ask(event) {
    event.preventDefault(); setBusy(true); setError(''); setResult(null);
    try {
      const response = await fetch('/api/ask', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ question, documents, mode }) });
      const data = await response.json(); if (!response.ok) throw new Error(data.error); setResult(data);
    } catch (e) { setError(e.message || 'Something went wrong. Please try again.'); } finally { setBusy(false); }
  }
  return <main>
    <header><a className="brand" href="/">▧ SourceDesk</a><span className="badge">LOCAL DOCUMENT WORKSPACE</span></header>
    <section className="intro"><span className="eyebrow">YOUR KNOWLEDGE, CONNECTED</span><h1>Good answers start<br/>with your sources.</h1><p>Ask your documents a question. Follow the evidence back to the source.</p></section>
    <div className="workspace"><aside><div className="panel-heading"><h2>Library</h2><span>{documents.length} / 8</span></div><p className="muted">A small collection. A clearer picture.</p>
      <div className="documents">{documents.map((doc, i) => <div className="document" key={`${i}-${doc.title}`}><span className="file-icon">≡</span><div><strong>{doc.title}</strong><small>{doc.text.length.toLocaleString()} characters</small></div><button disabled={busy} className="remove" aria-label={`Remove ${doc.title}`} onClick={() => { setDocuments(documents.filter((_, n) => n !== i)); setResult(null); }}>×</button></div>)}</div>
      <label className="upload">+ Add documents<input disabled={busy} type="file" multiple accept=".txt,.md" onChange={upload}/></label><p className="hint">Plain text or Markdown · 30,000 characters total</p><button disabled={busy} className="text-button" onClick={() => { setDocuments(samples); setResult(null); setError(''); }}>Restore sample library</button>
      <div className="privacy"><strong>Private by design</strong><p>Documents stay in this session. Local RAG sends them only to your configured Ollama server.</p></div></aside>
    <section className="query-panel"><div className="panel-heading"><h2>Ask your library</h2><span className="pill">WITH SOURCES</span></div>
      <form onSubmit={ask}><label htmlFor="mode">Answer mode</label><select id="mode" disabled={busy} value={mode} onChange={e => { setMode(e.target.value); setResult(null); }}><option value="demo">Sample search · no model required</option><option value="local">Local RAG · Ollama</option></select><label htmlFor="question">Your question</label><textarea id="question" maxLength={1000} disabled={busy} value={question} onChange={e => setQuestion(e.target.value)} placeholder="What would you like to find out?" required/><div className="form-footer"><span>{mode === 'demo' ? 'Returns matching excerpts, without generation.' : 'Semantic retrieval + a locally generated answer.'}</span><button className="primary" disabled={busy || !documents.length || !question.trim()}>{busy ? 'Reading sources…' : 'Find answer'}</button></div></form>
      {error && <p role="alert" className="error">{error}</p>}
      <div aria-live="polite">{result ? <article className="answer"><span className="eyebrow">{result.mode === 'demo' ? 'MATCHING EXCERPTS' : 'GROUNDED ANSWER'}</span><p className="answer-text">{result.answer}</p><h3>Source passages</h3>{result.sources.map((s, i) => <details key={i}><summary><b>[{i + 1}]</b> {s.title} <span>Passage {s.chunk}</span></summary><p>{s.text}</p></details>)}</article> : <div className="empty"><span>▤</span><h3>Less searching. More understanding.</h3><p>Your answer and supporting passages will appear here.</p><button disabled={busy} className="suggestion" onClick={() => setQuestion('What are the core collaboration hours?')}>Try: What are our collaboration hours?</button></div>}</div>
    </section></div><footer>SourceDesk <span>Next.js · Node.js · Local retrieval</span></footer>
  </main>;
}
