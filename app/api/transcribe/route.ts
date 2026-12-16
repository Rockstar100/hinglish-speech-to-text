import { NextRequest, NextResponse } from 'next/server';
import { isGeminiConfigured, transcribeAudio } from '@/lib/gemini';
import { requireUser } from '@/lib/session';

// Lets the browser know whether the server-side Gemini fallback is available.
export async function GET(request: NextRequest) {
  const user = await requireUser(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  return NextResponse.json({ geminiEnabled: isGeminiConfigured() });
}

export async function POST(request: NextRequest) {
  const user = await requireUser(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  if (!isGeminiConfigured()) {
    return NextResponse.json(
      {
        error:
          'Server-side transcription is not enabled (GEMINI_API_KEY is not set). Please use Google Chrome or Microsoft Edge, which transcribe speech directly in the browser.',
        code: 'NO_API_KEY',
      },
      { status: 503 }
    );
  }

  try {
    const formData = await request.formData();
    const audioFile = formData.get('audio');

    if (!audioFile || typeof audioFile === 'string') {
      return NextResponse.json(
        { error: 'Audio file is required' },
        { status: 400 }
      );
    }

    const mimeType = (audioFile.type || 'audio/wav').split(';')[0];
    const arrayBuffer = await audioFile.arrayBuffer();
    const base64Audio = Buffer.from(arrayBuffer).toString('base64');

    const text = await transcribeAudio(base64Audio, mimeType);

    return NextResponse.json({ text });
  } catch (error) {
    console.error('Error in transcribe API:', error);
    const message =
      error instanceof Error ? error.message : 'Failed to transcribe audio';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
