import fs from 'fs';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
// Import internal lib directly to avoid pdf-parse's index.js test-file bug in ESM
const pdfParse = require('pdf-parse/lib/pdf-parse.js');

export const extractTextFromPdf = async (filePath) => {
  const dataBuffer = fs.readFileSync(filePath);
  const data = await pdfParse(dataBuffer);
  const text = (data.text || '').replace(/\s+/g, ' ').trim();
  return {
    text,
    numpages: data.numpages || 0,
  };
};

export const chunkText = (text, maxChunkLength = 6000, maxChunks = 3) => {
  if (!text) return [];
  const chunks = [];
  let cursor = 0;
  while (cursor < text.length && chunks.length < maxChunks) {
    let end = Math.min(cursor + maxChunkLength, text.length);
    if (end < text.length) {
      const lastPeriod = text.lastIndexOf('.', end);
      if (lastPeriod > cursor + maxChunkLength * 0.6) {
        end = lastPeriod + 1;
      }
    }
    const slice = text.slice(cursor, end).trim();
    if (slice.length > 50) {
      chunks.push(slice);
    }
    cursor = end;
  }
  return chunks;
};
