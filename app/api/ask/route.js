import { answer } from '../../../lib/rag.js';
export const runtime = 'nodejs';
export async function POST(request) {
  let data;
  try {
    const reader = request.body?.getReader();
    if (!reader) return Response.json({ error: 'Request body is required.' }, { status: 400 });
    const pieces = []; let bytes = 0;
    while (true) {
      const { value, done } = await reader.read(); if (done) break;
      bytes += value.byteLength;
      if (bytes > 150000) { await reader.cancel(); return Response.json({ error: 'Documents are too large.' }, { status: 413 }); }
      pieces.push(Buffer.from(value));
    }
    data = JSON.parse(Buffer.concat(pieces).toString('utf8'));
  } catch { return Response.json({ error: 'Invalid JSON body.' }, { status: 400 }); }
  if (!data || typeof data.question !== 'string' || !data.question.trim() || data.question.length > 1000 ||
      !['demo', 'local'].includes(data.mode) || !Array.isArray(data.documents) || !data.documents.length || data.documents.length > 8 ||
      data.documents.some(d => !d || typeof d.title !== 'string' || !d.title.trim() || d.title.length > 120 || typeof d.text !== 'string' || !d.text.trim()) ||
      data.documents.reduce((n, d) => n + d.text.length, 0) > 30000) {
    return Response.json({ error: 'Provide a question, a valid mode, and 1–8 documents (30,000 characters total).' }, { status: 400 });
  }
  try { return Response.json(await answer(data.question.trim(), data.documents, data.mode)); }
  catch { return Response.json({ error: 'Cannot reach the local models. Start Ollama and pull nomic-embed-text and llama3.2, or switch to sample search.' }, { status: 502 }); }
}
