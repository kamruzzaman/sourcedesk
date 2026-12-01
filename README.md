# SourceDesk

A compact document question-answering project built with **Next.js**, **React**, and a **Node.js** API. Upload Markdown or text files, ask a question, and inspect the source passages behind the answer.

## Features

- Responsive document workspace with a built-in sample library
- Overlapping text chunks and cosine-similarity retrieval
- Local embeddings and answer generation through Ollama
- Numbered source references with expandable passages
- A model-free sample search mode for exploring the interface
- Request size limits, input validation, timeouts, and readable errors

## Quick start

Requires Node.js 22 or newer.

```sh
npm ci
npm run dev
```

Open http://localhost:3000. Sample search works immediately and returns matching excerpts; it does not generate answers.

## Enable local RAG

Install [Ollama](https://ollama.com), start its server, and download the models:

```sh
ollama pull nomic-embed-text
ollama pull llama3.2
cp .env.example .env.local
npm run dev
```

Choose **Local RAG · Ollama** in the app. The default server is `http://localhost:11434`. Configure `OLLAMA_URL`, `EMBED_MODEL`, and `CHAT_MODEL` in `.env.local` if needed. Keep environment files out of version control.

## How it works

1. The browser holds up to eight documents in session memory.
2. The Node.js route validates the question and document payload.
3. Documents are divided into 900-character passages with 150-character overlap.
4. Ollama embeds the question and passages; cosine similarity selects four passages.
5. The chat model generates an answer from those passages and includes numbered citations.
6. The UI displays the answer beside inspectable evidence.

No database or API key is required. Documents are re-embedded on each question to keep this small example stateless and easy to run. Refreshing the page resets the library. Document text is sent to the Next.js server, then to the configured Ollama host in local RAG mode.

## API

`POST /api/ask`

```json
{
  "question": "When do we roll back?",
  "mode": "local",
  "documents": [
    { "title": "Release notes", "text": "Roll back if error rates exceed 2%." }
  ]
}
```

Returns `answer`, `mode`, and `sources` containing the document title, passage number, text, and retrieval score. Use `demo` for keyword-based excerpt search.

## Checks and production build

```sh
npm test
npm run build
npm start
```

GitHub Actions runs the tests and production build on pushes and pull requests.

## Scope

This is a small learning and portfolio project, not a multi-user document service. It accepts text and Markdown only, limits documents to 30,000 characters total, and does not persist uploads. Model citations are generated and should be checked against the displayed evidence. Before internet-facing deployment, add authentication, rate limits, a durable vector store, and operational monitoring. The Node.js host must be able to reach the configured Ollama server.

## References

- [Next.js documentation](https://nextjs.org/docs)
- [Ollama API](https://docs.ollama.com/api)

## License

MIT
