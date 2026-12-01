import test from 'node:test';
import assert from 'node:assert/strict';
import { chunk, cosine, answer } from '../lib/rag.js';
import { POST } from '../app/api/ask/route.js';
const documents = [{ title: 'Release', text: 'Roll back when error rates exceed 2%.' }];
test('chunks preserve overlap and final text', () => {
  assert.deepEqual(chunk('abcdefghij', 6, 2), ['abcdef', 'efghij']);
  assert.deepEqual(chunk('  '), []);
  assert.throws(() => chunk('abc', 2, 2));
});
test('cosine similarity handles orthogonal and zero vectors', () => {
  assert.equal(cosine([1, 0], [0, 1]), 0);
  assert.equal(cosine([1, 0], [1, 0]), 1);
  assert.equal(cosine([0, 0], [1, 0]), 0);
  assert.throws(() => cosine([1], [1, 2]));
});
test('sample retrieval returns evidence and handles no match', async () => {
  assert.equal((await answer('error rates', documents, 'demo')).sources[0].title, 'Release');
  assert.equal((await answer('penguins', documents, 'demo')).sources.length, 0);
});
const request = data => new Request('http://localhost/api/ask', { method: 'POST', body: JSON.stringify(data) });
test('API rejects invalid input and oversized bodies', async () => {
  for (const value of [null, {}, { question: 'x', documents: [null], mode: 'demo' }]) assert.equal((await POST(request(value))).status, 400);
  assert.equal((await POST(request({ text: 'x'.repeat(150001) }))).status, 413);
  assert.equal((await POST(request({ question: 'error', documents, mode: 'demo' }))).status, 200);
});
test('local pipeline ranks vectors and sends evidence to generation', async () => {
  const original = global.fetch;
  const calls = [];
  global.fetch = async (url, options) => {
    calls.push({ url, body: JSON.parse(options.body) });
    return Response.json(url.endsWith('/embed') ? { embeddings: [[1, 0], [1, 0]] } : { message: { content: 'Roll back above 2% [1].' } });
  };
  try {
    const result = await answer('rollback?', documents, 'local');
    assert.equal(result.sources[0].score, 1);
    assert.match(result.answer, /\[1\]/);
    assert.equal(JSON.parse(calls[1].body.messages[1].content).references[0].text, documents[0].text);
  } finally { global.fetch = original; }
});
