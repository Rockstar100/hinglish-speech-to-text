import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import VoiceRecorder from '@/components/VoiceRecorder';

let instance: FakeRecognition;

class FakeRecognition {
  lang = '';
  continuous = false;
  interimResults = false;
  onstart: (() => void) | null = null;
  onresult: ((e: unknown) => void) | null = null;
  onerror: ((e: unknown) => void) | null = null;
  onend: (() => void) | null = null;
  constructor() {
    instance = this;
  }
  start() {
    setTimeout(() => this.onstart?.(), 0);
  }
  stop() {
    setTimeout(() => this.onend?.(), 0);
  }
  abort() {}
}

function result(text: string, isFinal: boolean) {
  return { isFinal, 0: { transcript: text }, length: 1 };
}

describe('VoiceRecorder (Web Speech path)', () => {
  beforeEach(() => {
    (window as unknown as Record<string, unknown>).webkitSpeechRecognition = FakeRecognition;
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ geminiEnabled: false }),
    }) as unknown as typeof fetch;
  });

  it('uses hi-IN, keeps interim text and saves the final transcript on stop', async () => {
    const onComplete = vi.fn().mockResolvedValue(true);
    render(<VoiceRecorder onTranscriptionComplete={onComplete} />);

    fireEvent.click(screen.getByText('Start Recording'));
    await waitFor(() => expect(instance?.onresult).toBeTruthy());
    expect(instance.lang).toBe('hi-IN');
    expect(instance.continuous).toBe(true);

    await act(async () => {
      instance.onresult?.({
        results: [result('नमस्ते hello', true), result(' kaise ho', false)],
      });
    });
    expect(screen.getByText(/kaise ho/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Stop & Save' }));
    await waitFor(() => expect(onComplete).toHaveBeenCalled());
    const [text, , language] = onComplete.mock.calls[0];
    expect(text).toBe('नमस्ते hello kaise ho');
    expect(language).toMatch(/Hinglish/);
  });

  it('shows a clear message when the microphone is blocked', async () => {
    const onComplete = vi.fn();
    render(<VoiceRecorder onTranscriptionComplete={onComplete} />);
    fireEvent.click(screen.getByText('Start Recording'));
    await waitFor(() => expect(instance?.onerror).toBeTruthy());
    await act(async () => {
      instance.onerror?.({ error: 'not-allowed' });
      instance.onend?.();
    });
    expect((await screen.findByRole('alert')).textContent).toMatch(/Microphone access is blocked/);
    expect(onComplete).not.toHaveBeenCalled();
  });
});
