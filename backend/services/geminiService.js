import { GoogleGenAI, Type } from '@google/genai';

const mcqResponseSchema = {
  type: Type.ARRAY,
  items: {
    type: Type.OBJECT,
    properties: {
      question: {
        type: Type.OBJECT,
        properties: {
          en: { type: Type.STRING },
          ur: { type: Type.STRING },
        },
        required: ['en', 'ur'],
      },
      options: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            en: { type: Type.STRING },
            ur: { type: Type.STRING },
          },
          required: ['en', 'ur'],
        },
      },
      correctIndex: { type: Type.INTEGER },
      explanation: {
        type: Type.OBJECT,
        properties: {
          en: { type: Type.STRING },
          ur: { type: Type.STRING },
        },
        required: ['en', 'ur'],
      },
      difficulty: { type: Type.STRING },
    },
    required: ['question', 'options', 'correctIndex', 'explanation', 'difficulty'],
  },
};

const normalizeGeneratedMcq = (item) => {
  if (
    !item ||
    !item.question?.en ||
    !item.question?.ur ||
    !Array.isArray(item.options) ||
    item.options.length !== 4 ||
    item.options.some((opt) => !opt?.en || !opt?.ur)
  ) {
    return null;
  }

  const idx = Number(item.correctIndex);
  if (!Number.isInteger(idx) || idx < 0 || idx > 3) return null;

  const difficulty = ['easy', 'medium', 'hard'].includes(item.difficulty)
    ? item.difficulty
    : 'medium';

  return {
    question: { en: String(item.question.en).trim(), ur: String(item.question.ur).trim() },
    options: item.options.map((o) => ({ en: String(o.en).trim(), ur: String(o.ur).trim() })),
    correctIndex: idx,
    explanation: {
      en: String(item.explanation?.en || 'Authentic Seerah learning point.').trim(),
      ur: String(item.explanation?.ur || 'سیرتِ نبوی ﷺ کا مستند سبق۔').trim(),
    },
    difficulty,
  };
};

export const generateBilingualMcqsFromChunk = async ({
  chunkText,
  chapterTitleEn,
  chapterTitleUr,
  count = 5,
}) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'your_google_gemini_api_key_here') {
    throw new Error(
      'GEMINI_API_KEY is not configured in backend .env. Please add a valid Gemini API key.'
    );
  }

  const ai = new GoogleGenAI({ apiKey });

  const prompt = `You are an expert Islamic scholar and youth educator creating authentic, historically accurate Seerah (Biography of Prophet Muhammad ﷺ) quiz questions for youth aged 10-18.

Chapter Context:
- English Title: ${chapterTitleEn}
- Urdu Title: ${chapterTitleUr}

Based strictly on the following Seerah text excerpt, generate ${count} engaging, accurate multiple-choice questions (MCQs).
Requirements:
1. Every question, all 4 options, and the 1-2 line explanation MUST be provided in BOTH English ("en") and natural, respectful Urdu ("ur").
2. Use "ﷺ" respectfully where Prophet Muhammad is mentioned.
3. Ensure historical accuracy and clear, age-appropriate language for youth aged 10-18.
4. "correctIndex" must be an integer 0, 1, 2, or 3 corresponding to the correct option in the "options" array.
5. "difficulty" must be one of: "easy", "medium", "hard".

Text Excerpt:
"""
${chunkText}
"""`;

  let response;
  try {
    response = await ai.models.generateContent({
      model: 'gemini-3.5-flash-lite',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: mcqResponseSchema,
        temperature: 0.4,
      },
    });
  } catch (apiErr) {
    const status = apiErr?.status || apiErr?.code || 502;
    const detail = apiErr?.message || 'Unknown Gemini API error';
    console.error(`[Gemini API Error] (${status}):`, detail);
    const cleanErr = new Error(`Gemini AI request failed (${status}): ${detail}`);
    cleanErr.status = Number.isInteger(status) && status >= 400 && status < 600 ? status : 502;
    throw cleanErr;
  }

  const rawText = response.text;
  if (!rawText) return [];

  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    const match = rawText.match(/\[[\s\S]*\]/);
    parsed = match ? JSON.parse(match[0]) : [];
  }

  if (!Array.isArray(parsed)) return [];
  return parsed.map(normalizeGeneratedMcq).filter(Boolean);
};
