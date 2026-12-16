import { describe, it, expect, afterEach, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { GET, POST } from '@/app/api/transcribe/route';

vi.mock('@/lib/session', () => ({
  requireUser: vi.fn(async () => ({
    id: 'user-1',
    email: 'ada@example.com',
    name: 'Ada',
  })),
}));

describe('/api/transcribe without GEMINI_API_KEY', () => {
  const original = process.env.GEMINI_API_KEY;
  afterEach(() => {
    if (original === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = original;
  });

  it('reports geminiEnabled=false', async () => {
    delete process.env.GEMINI_API_KEY;
    const res = await GET(new NextRequest('http://localhost/api/transcribe'));
    expect(await res.json()).toEqual({ geminiEnabled: false });
  });

  it('returns a clear 503 message instead of a generic failure', async () => {
    delete process.env.GEMINI_API_KEY;
    const req = new NextRequest('http://localhost/api/transcribe', {
      method: 'POST',
      body: new FormData(),
    });
    const res = await POST(req);
    const body = await res.json();
    expect(res.status).toBe(503);
    expect(body.code).toBe('NO_API_KEY');
    expect(body.error).toMatch(/Chrome or Microsoft Edge/);
  });

  it('reports geminiEnabled=true when a key is set', async () => {
    process.env.GEMINI_API_KEY = 'test-key';
    const res = await GET(new NextRequest('http://localhost/api/transcribe'));
    expect(await res.json()).toEqual({ geminiEnabled: true });
  });
});
