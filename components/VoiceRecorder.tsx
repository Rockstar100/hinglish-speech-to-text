'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { blobToWav } from '@/lib/wav';

interface VoiceRecorderProps {
  /** Resolves true when the transcript was saved successfully. */
  onTranscriptionComplete: (
    text: string,
    duration: number,
    language: string
  ) => Promise<boolean> | boolean;
}

const LANGUAGES = [
  { code: 'hi-IN', label: 'Hindi + English (Hinglish)', saved: 'Hindi/English (Hinglish)' },
  { code: 'en-IN', label: 'English (India)', saved: 'English (India)' },
  { code: 'en-US', label: 'English (US)', saved: 'English (US)' },
];

// Gemini path is capped so the WAV upload stays under Vercel's 4.5 MB body limit.
const MAX_GEMINI_SECONDS = 110;

/* eslint-disable @typescript-eslint/no-explicit-any */
function getSpeechRecognition(): any {
  if (typeof window === 'undefined') return null;
  const w = window as any;
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

const nowMs = () => Date.now();

function pickMimeType(): string | undefined {
  if (typeof MediaRecorder === 'undefined') return undefined;
  const candidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];
  return candidates.find((t) => MediaRecorder.isTypeSupported(t));
}

export default function VoiceRecorder({ onTranscriptionComplete }: VoiceRecorderProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [committed, setCommitted] = useState('');
  const [interim, setInterim] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [langCode, setLangCode] = useState('hi-IN');
  const [speechSupported, setSpeechSupported] = useState<boolean | null>(null);
  const [geminiEnabled, setGeminiEnabled] = useState(false);

  // Mutable state used inside recognition callbacks (avoids stale closures).
  const onCompleteRef = useRef(onTranscriptionComplete);
  useEffect(() => {
    onCompleteRef.current = onTranscriptionComplete;
  }, [onTranscriptionComplete]);
  const recognitionRef = useRef<any>(null);
  const wantRunningRef = useRef(false);
  const committedRef = useRef('');
  const sessionFinalRef = useRef('');
  const interimRef = useRef('');
  const startTimeRef = useRef(0);
  const langRef = useRef('hi-IN');
  const geminiEnabledRef = useRef(false);
  const failedRef = useRef(false);
  const recognitionEndedRef = useRef(true);
  const finishedRef = useRef(true);
  const finishTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const capTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const streamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recorderStoppedRef = useRef(true);

  useEffect(() => {
    // Detect browser support after mount (avoids SSR/hydration mismatch).
    const supported = !!getSpeechRecognition();
    queueMicrotask(() => setSpeechSupported(supported));
    fetch('/api/transcribe')
      .then((r) => (r.ok ? r.json() : { geminiEnabled: false }))
      .then((d) => {
        geminiEnabledRef.current = !!d.geminiEnabled;
        setGeminiEnabled(!!d.geminiEnabled);
      })
      .catch(() => {});

    return () => {
      wantRunningRef.current = false;
      finishedRef.current = true;
      try {
        recognitionRef.current?.abort();
      } catch {}
      streamRef.current?.getTracks().forEach((t) => t.stop());
      if (finishTimerRef.current) clearTimeout(finishTimerRef.current);
      if (capTimerRef.current) clearTimeout(capTimerRef.current);
    };
  }, []);

  const langInfo = () => LANGUAGES.find((l) => l.code === langRef.current) ?? LANGUAGES[0];

  const currentText = () =>
    (committedRef.current + sessionFinalRef.current + interimRef.current).replace(/\s+/g, ' ').trim();

  const resetTranscript = () => {
    committedRef.current = '';
    sessionFinalRef.current = '';
    interimRef.current = '';
    setCommitted('');
    setInterim('');
  };

  const stopAudioCapture = () => {
    const mr = mediaRecorderRef.current;
    if (mr && mr.state !== 'inactive') {
      try {
        mr.stop();
      } catch {}
    } else {
      recorderStoppedRef.current = true;
    }
  };

  const releaseStream = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  };

  const saveText = async (text: string, duration: number) => {
    const ok = await onCompleteRef.current(text, duration, langInfo().saved);
    if (ok) {
      setNotice('Saved to your history below.');
      resetTranscript();
    } else {
      setError('Could not save the transcript to the database. Your text is kept above; please try again.');
    }
  };

  const transcribeWithGemini = async (duration: number) => {
    const raw = new Blob(chunksRef.current, {
      type: mediaRecorderRef.current?.mimeType || 'audio/webm',
    });
    chunksRef.current = [];
    if (raw.size === 0) return false;

    setIsProcessing(true);
    setError(null);
    try {
      const wav = await blobToWav(raw);
      const form = new FormData();
      form.append('audio', wav, 'recording.wav');
      const res = await fetch('/api/transcribe', { method: 'POST', body: form });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'Transcription failed. Please try again, or use Chrome / Edge.');
        return true;
      }
      const text = String(data.text || '').trim();
      if (!text) {
        setError('No speech was detected. Please try again and speak clearly near the microphone.');
        return true;
      }
      committedRef.current = text;
      setCommitted(text);
      await saveText(text, duration);
    } catch (err) {
      console.error('Gemini transcription failed:', err);
      setError('Could not process the recording in this browser. Please use Chrome or Edge.');
    } finally {
      setIsProcessing(false);
    }
    return true;
  };

  // Runs once both recognition and the audio recorder have fully stopped.
  const finish = useCallback(async () => {
    if (finishedRef.current) return;
    if (!recognitionEndedRef.current || !recorderStoppedRef.current) return;
    finishedRef.current = true;
    if (finishTimerRef.current) clearTimeout(finishTimerRef.current);
    if (capTimerRef.current) clearTimeout(capTimerRef.current);

    setIsRecording(false);
    setInterim('');
    releaseStream();

    const duration = (nowMs() - startTimeRef.current) / 1000;
    const text = currentText();
    sessionFinalRef.current = '';
    interimRef.current = '';

    if (text) {
      committedRef.current = text;
      setCommitted(text);
      await saveText(text, duration);
      return;
    }

    // Nothing from the browser recognizer: try Gemini if it is enabled and we recorded audio.
    if (geminiEnabledRef.current && chunksRef.current.length > 0) {
      await transcribeWithGemini(duration);
      return;
    }

    setError((prev) => prev ?? 'No speech was detected. Please check your microphone and try again.');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const requestFinish = () => {
    finish();
  };

  const startRecognition = () => {
    const SR = getSpeechRecognition();
    const recognition = new SR();
    recognition.lang = langRef.current;
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      recognitionEndedRef.current = false;
      sessionFinalRef.current = '';
    };

    recognition.onresult = (event: any) => {
      let final = '';
      let interimText = '';
      for (let i = 0; i < event.results.length; i++) {
        const r = event.results[i];
        if (r.isFinal) final += r[0].transcript + ' ';
        else interimText += r[0].transcript;
      }
      sessionFinalRef.current = final;
      interimRef.current = interimText;
      setCommitted((committedRef.current + final).replace(/\s+/g, ' ').trimStart());
      setInterim(interimText);
      setError(null);
    };

    recognition.onerror = (event: any) => {
      const code = event.error as string;
      if (code === 'no-speech' || code === 'aborted') return; // harmless; onend restarts
      failedRef.current = true;
      wantRunningRef.current = false;
      if (code === 'not-allowed' || code === 'service-not-allowed') {
        setError(
          'Microphone access is blocked. Click the lock icon in the address bar, allow the microphone for this site, then try again.'
        );
      } else if (code === 'audio-capture') {
        setError('No microphone was found. Please connect a microphone and try again.');
      } else if (code === 'network') {
        setError(
          geminiEnabledRef.current
            ? 'The browser speech service is unreachable, using server transcription instead.'
            : 'The browser speech service is unreachable (this happens in Brave and some other browsers, or when offline). Please use Google Chrome or Microsoft Edge.'
        );
      } else if (code === 'language-not-supported') {
        setError('This language is not supported by your browser. Choose another language.');
      } else {
        setError(`Speech recognition error: ${code}. Please try Google Chrome or Microsoft Edge.`);
      }
    };

    recognition.onend = () => {
      // Commit this session's final text, then restart if the user is still recording.
      committedRef.current = (committedRef.current + sessionFinalRef.current).replace(/\s+/g, ' ').trimStart();
      sessionFinalRef.current = '';
      if (wantRunningRef.current) {
        try {
          startRecognition();
          return;
        } catch {
          // fall through to finish
        }
      }
      recognitionEndedRef.current = true;
      requestFinish();
    };

    recognitionRef.current = recognition;
    recognition.start();
  };

  const startRecording = async () => {
    setError(null);
    setNotice(null);
    resetTranscript();
    failedRef.current = false;
    chunksRef.current = [];
    startTimeRef.current = nowMs();

    const SR = getSpeechRecognition();
    const useSpeech = !!SR;

    if (!useSpeech && !geminiEnabledRef.current) {
      setError(
        'Live speech recognition is not available in this browser. Please open this page in Google Chrome or Microsoft Edge.'
      );
      return;
    }

    try {
      // Record audio when Gemini is enabled (backup / primary) so it works in any browser.
      if (geminiEnabledRef.current || !useSpeech) {
        if (!navigator.mediaDevices?.getUserMedia) {
          setError('Microphone access is not available. Open the site over HTTPS in Chrome or Edge.');
          return;
        }
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        streamRef.current = stream;
        const mimeType = pickMimeType();
        const mr = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
        mediaRecorderRef.current = mr;
        recorderStoppedRef.current = false;
        mr.ondataavailable = (e) => {
          if (e.data.size > 0) chunksRef.current.push(e.data);
        };
        mr.onstop = () => {
          recorderStoppedRef.current = true;
          requestFinish();
        };
        mr.start(1000);
        capTimerRef.current = setTimeout(() => stopRecording(), MAX_GEMINI_SECONDS * 1000);
      } else {
        recorderStoppedRef.current = true;
      }

      finishedRef.current = false;
      wantRunningRef.current = true;
      recognitionEndedRef.current = true;
      if (useSpeech) {
        startRecognition();
      }
      setIsRecording(true);
    } catch (err: any) {
      console.error('Error starting recording:', err);
      wantRunningRef.current = false;
      finishedRef.current = true;
      releaseStream();
      if (err?.name === 'NotAllowedError' || err?.name === 'SecurityError') {
        setError(
          'Microphone access is blocked. Click the lock icon in the address bar, allow the microphone for this site, then try again.'
        );
      } else if (err?.name === 'NotFoundError') {
        setError('No microphone was found. Please connect a microphone and try again.');
      } else {
        setError('Could not start recording: ' + (err?.message || 'unknown error'));
      }
    }
  };

  const stopRecording = () => {
    if (finishedRef.current) return;
    wantRunningRef.current = false;
    setIsRecording(false);

    try {
      recognitionRef.current?.stop();
    } catch {}
    if (!getSpeechRecognition() || recognitionEndedRef.current) {
      recognitionEndedRef.current = true;
    }
    stopAudioCapture();

    // Safety net in case the browser never fires onend.
    finishTimerRef.current = setTimeout(() => {
      recognitionEndedRef.current = true;
      recorderStoppedRef.current = true;
      finish();
    }, 3000);
    requestFinish();
  };

  const onChangeLang = (code: string) => {
    langRef.current = code;
    setLangCode(code);
  };

  const shown = (committed + (interim ? ' ' + interim : '')).trim();
  const busy = isProcessing;

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <h2 className="text-2xl font-bold mb-4">Real-time Speech Transcription</h2>

      {error && (
        <div role="alert" className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}
      {notice && !error && (
        <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded mb-4">
          {notice}
        </div>
      )}

      <div className="mb-4 flex flex-wrap items-center gap-4">
        <label className="text-sm text-gray-700">
          Language:{' '}
          <select
            value={langCode}
            onChange={(e) => onChangeLang(e.target.value)}
            disabled={isRecording || busy}
            className="ml-1 border border-gray-300 rounded px-2 py-1"
          >
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.label}
              </option>
            ))}
          </select>
        </label>

        <button
          onClick={isRecording ? stopRecording : startRecording}
          disabled={busy}
          className={`px-6 py-3 rounded-lg font-semibold text-white transition-colors ${
            isRecording
              ? 'bg-red-500 hover:bg-red-600'
              : busy
              ? 'bg-gray-400 cursor-not-allowed'
              : 'bg-blue-500 hover:bg-blue-600'
          }`}
        >
          {busy ? 'Transcribing...' : isRecording ? 'Stop & Save' : 'Start Recording'}
        </button>

        {isRecording && <span className="text-red-500 animate-pulse">● Listening... speak now</span>}
      </div>

      {(shown || isRecording) && (
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
          <h3 className="text-lg font-semibold mb-2">Live Transcript:</h3>
          <p className="text-gray-800 min-h-6">
            {committed}
            {interim && <span className="text-gray-500 italic"> {interim}</span>}
            {!shown && <span className="text-gray-400">Waiting for speech...</span>}
          </p>
        </div>
      )}

      <div className="mt-4 text-sm text-gray-600">
        {speechSupported === false && !geminiEnabled ? (
          <p className="text-orange-600">
            ⚠ This browser does not support live speech recognition. Please use Google Chrome or Microsoft Edge.
          </p>
        ) : speechSupported ? (
          <p className="text-green-600">
            ✓ Live transcription uses your browser&apos;s speech recognition (best in Google Chrome / Microsoft Edge,
            needs internet and microphone permission).
          </p>
        ) : (
          <p className="text-green-600">✓ Audio is transcribed by the server (Gemini), works in any browser.</p>
        )}
        <p className="mt-2">
          <strong>Hinglish tip:</strong> keep &quot;Hindi + English (Hinglish)&quot; selected. It understands Hindi and
          English words in the same sentence. Press <em>Stop &amp; Save</em> to save the transcript to your history.
        </p>
      </div>
    </div>
  );
}
