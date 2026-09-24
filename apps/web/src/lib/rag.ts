// Retrieval for the admin dashboard's question box. Splits this stream's own documents
// into passages under their nearest heading and ranks them for a question with BM25,
// a plain term-frequency scoring. No embedding model, no vector store, no network: the
// documents are small and the point is to show the model only what it needs, with a
// citation for every passage. The AI service answers from the passages returned here.

export type Passage = {
  id: string;
  source: string;
  heading: string;
  text: string;
};

const MAX_PASSAGE = 700;

/// Splits a markdown document into passages. Each heading starts a new passage, long
/// sections are cut at paragraph boundaries, and every passage carries its heading.
export function splitMarkdown(source: string, markdown: string): Passage[] {
  const passages: Passage[] = [];
  let heading = source;
  let buffer: string[] = [];
  let n = 0;

  const flush = () => {
    const text = buffer.join("\n").trim();
    buffer = [];
    if (!text) return;
    for (const piece of cut(text)) {
      n += 1;
      passages.push({ id: `${source}:${n}`, source, heading, text: piece });
    }
  };

  for (const block of markdown.split(/\n\s*\n/)) {
    const line = block.trim();
    if (!line) continue;
    const h = line.match(/^#{1,6}\s+(.+)$/);
    if (h && !line.includes("\n")) {
      flush();
      heading = h[1].trim();
      continue;
    }
    if (buffer.join("\n").length + line.length > MAX_PASSAGE) flush();
    buffer.push(line);
  }
  flush();
  return passages;
}

/// Cuts a block that is longer than the passage size at sentence ends.
function cut(text: string): string[] {
  if (text.length <= MAX_PASSAGE) return [text];
  const out: string[] = [];
  let current = "";
  for (const sentence of text.split(/(?<=[.!?])\s+/)) {
    if (current && current.length + sentence.length > MAX_PASSAGE) {
      out.push(current.trim());
      current = "";
    }
    current += `${sentence} `;
  }
  if (current.trim()) out.push(current.trim());
  return out;
}

const STOP = new Set(["the", "a", "an", "and", "or", "of", "to", "in", "on", "for", "is", "are", "was", "were", "be", "it", "this", "that", "with", "as", "by", "at", "from", "which", "what", "how", "does", "do", "did", "we", "our", "its", "their", "not", "no", "yes", "than", "then", "so", "if", "into", "per", "any", "all"]);

/// Lower case word tokens without stop words. Plurals are trimmed to a plain stem so
/// "criteria" and "criterion" or "step" and "steps" match.
export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter((w) => w.length > 1 && !STOP.has(w))
    .map(stem);
}

function stem(word: string): string {
  if (word.endsWith("ies") && word.length > 4) return `${word.slice(0, -3)}y`;
  if (word.endsWith("es") && word.length > 4) return word.slice(0, -2);
  if (word.endsWith("s") && word.length > 3) return word.slice(0, -1);
  return word;
}

/// Ranks passages for a question with BM25 (k1 = 1.2, b = 0.75) and returns the top k.
/// Passages with no term in common with the question are never returned.
export function searchPassages(passages: Passage[], question: string, k = 6): Array<Passage & { score: number }> {
  const query = [...new Set(tokenize(question))];
  if (!query.length || !passages.length) return [];
  const docs = passages.map((p) => tokenize(`${p.heading} ${p.text}`));
  const avg = docs.reduce((a, d) => a + d.length, 0) / docs.length;
  const df = new Map<string, number>();
  for (const d of docs) for (const t of new Set(d)) df.set(t, (df.get(t) ?? 0) + 1);
  const n = docs.length;
  const scored = passages.map((p, i) => {
    const d = docs[i];
    const tf = new Map<string, number>();
    for (const t of d) tf.set(t, (tf.get(t) ?? 0) + 1);
    let score = 0;
    for (const t of query) {
      const f = tf.get(t);
      if (!f) continue;
      const idf = Math.log(1 + (n - (df.get(t) ?? 0) + 0.5) / ((df.get(t) ?? 0) + 0.5));
      score += idf * ((f * 2.2) / (f + 1.2 * (1 - 0.75 + 0.75 * (d.length / avg))));
    }
    return { ...p, score };
  });
  return scored
    .filter((p) => p.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, k);
}
