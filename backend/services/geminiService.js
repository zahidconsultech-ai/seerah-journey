import { GoogleGenAI, Type } from '@google/genai';

const MODEL_CHAIN = ['gemini-3.5-flash-lite', 'gemini-2.5-flash-lite', 'gemini-2.0-flash'];
const RETRY_DELAYS_MS = [2000, 4000, 6000];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const extractStatusAndMessage = (err) => {
  const rawMsg = String(err?.message || '');
  let status = Number(err?.status || err?.code || 0);

  // Inspect embedded JSON if SDK wrapped an HTTP response body inside message
  if (!status || rawMsg.trim().startsWith('{')) {
    try {
      const jsonMatch = rawMsg.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        status = Number(parsed?.error?.code || parsed?.code || status);
      }
    } catch {
      // Ignore JSON parse errors
    }
  }

  if (!status) {
    if (/503|UNAVAILABLE|high demand/i.test(rawMsg)) status = 503;
    else if (/429|RESOURCE_EXHAUSTED|quota|rate limit/i.test(rawMsg)) status = 429;
    else if (/404|NOT_FOUND|no longer available/i.test(rawMsg)) status = 404;
    else if (/401|403|API_KEY_INVALID|PERMISSION_DENIED/i.test(rawMsg)) status = 401;
  }

  return { status: status || 502, rawMsg };
};

const toFriendlyGeminiError = (status, rawMsg) => {
  if (status === 503) {
    return new Error(
      'Gemini AI is temporarily busy (high demand). Your PDF is safely saved in the Library — please click "Retry AI MCQ Generation" in a moment.'
    );
  }
  if (status === 429) {
    return new Error(
      'Gemini AI rate limit reached. Your PDF is safely saved — please wait a few seconds and click "Retry AI MCQ Generation".'
    );
  }
  if (status === 401 || status === 403) {
    return new Error(
      'Gemini API key is invalid or unauthorized. Please verify GEMINI_API_KEY in backend settings.'
    );
  }
  if (status === 404) {
    return new Error(
      'No compatible Gemini model was available right now. Your PDF is safely saved — please retry shortly.'
    );
  }

  // Strip raw JSON payloads if any
  const cleaned = rawMsg.replace(/\{[\s\S]*\}/g, '').trim();
  return new Error(
    cleaned || 'Gemini AI could not process this request right now. Your PDF is safely saved — please retry.'
  );
};

const callWithRetryAndFallback = async (ai, prompt) => {
  let lastStatus = 502;
  let lastRawMsg = '';

  for (let mIdx = 0; mIdx < MODEL_CHAIN.length; mIdx += 1) {
    const modelName = MODEL_CHAIN[mIdx];
    const maxAttempts = mIdx === 0 ? 3 : 2; // 3 attempts on primary, 2 on fallback models

    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      try {
        const response = await ai.models.generateContent({
          model: modelName,
          contents: prompt,
          config: {
            responseMimeType: 'application/json',
            responseSchema: mcqResponseSchema,
            temperature: 0.4,
          },
        });
        return { response, modelUsed: modelName };
      } catch (err) {
        const { status, rawMsg } = extractStatusAndMessage(err);
        lastStatus = status;
        lastRawMsg = rawMsg;
        console.error(
          `[Gemini API Error] model=${modelName} attempt=${attempt}/${maxAttempts} status=${status}:`,
          rawMsg
        );

        // Auth errors won't recover on retry or fallback
        if (status === 401 || status === 403) {
          const friendly = toFriendlyGeminiError(status, rawMsg);
          friendly.status = status;
          throw friendly;
        }

        // Model unavailable/not found -> jump immediately to next fallback model
        if (status === 404) {
          break;
        }

        // Transient 503 / 429 -> exponential backoff (2s, 4s, 6s) before retrying
        const isTransient = status === 503 || status === 429;
        if (isTransient && attempt < maxAttempts) {
          const delayMs = RETRY_DELAYS_MS[attempt - 1] || 4000;
          console.warn(`[Gemini Retry] Waiting ${delayMs}ms before retry on ${modelName}...`);
          await sleep(delayMs);
          continue;
        }

        // Non-transient error or retries exhausted -> try next fallback model
        break;
      }
    }
  }

  const friendly = toFriendlyGeminiError(lastStatus, lastRawMsg);
  friendly.status = lastStatus >= 400 && lastStatus < 600 ? lastStatus : 503;
  throw friendly;
};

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
    const err = new Error(
      'GEMINI_API_KEY is not configured in backend settings. Please add a valid Gemini API key.'
    );
    err.status = 400;
    throw err;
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

  const { response, modelUsed } = await callWithRetryAndFallback(ai, prompt);

  const rawText = response.text;
  if (!rawText) return { mcqs: [], modelUsed };

  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    const match = rawText.match(/\[[\s\S]*\]/);
    parsed = match ? JSON.parse(match[0]) : [];
  }

  if (!Array.isArray(parsed)) return { mcqs: [], modelUsed };
  return {
    mcqs: parsed.map(normalizeGeneratedMcq).filter(Boolean),
    modelUsed,
  };
};
