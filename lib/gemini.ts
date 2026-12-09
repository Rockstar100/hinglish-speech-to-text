import { GoogleGenerativeAI } from '@google/generative-ai';

let genAI: GoogleGenerativeAI | null = null;

export class MissingApiKeyError extends Error {
  constructor() {
    super('GEMINI_API_KEY is not set');
    this.name = 'MissingApiKeyError';
  }
}

export function isGeminiConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY);
}

export function getGeminiClient() {
  const key = process.env.GEMINI_API_KEY;
  if (!key) {
    throw new MissingApiKeyError();
  }

  if (!genAI) {
    genAI = new GoogleGenerativeAI(key);
  }

  return genAI;
}

const PROMPT =
  'Transcribe this audio exactly as spoken. The speaker may mix Hindi and English (Hinglish). ' +
  'Write Hindi words in Devanagari script and English words in Latin script. ' +
  'Return only the transcript text, with no preface, quotes or commentary. ' +
  'If there is no speech, return an empty string.';

export async function transcribeAudio(
  audioData: string,
  mimeType = 'audio/wav'
): Promise<string> {
  const client = getGeminiClient();
  const model = client.getGenerativeModel({
    model: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
  });

  try {
    const result = await model.generateContent([
      { inlineData: { mimeType, data: audioData } },
      PROMPT,
    ]);
    return result.response.text().trim();
  } catch (error) {
    console.error('Error transcribing audio:', error);
    const detail = error instanceof Error ? error.message : String(error);
    throw new Error(`Gemini transcription failed: ${detail}`);
  }
}
