'use client';

import { useState, useRef, useEffect } from 'react';

interface VoiceRecorderProps {
  onTranscriptionComplete: (text: string, duration: number) => void;
}

export default function VoiceRecorder({ onTranscriptionComplete }: VoiceRecorderProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [useWebSpeech, setUseWebSpeech] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recognitionRef = useRef<any>(null);
  const startTimeRef = useRef<number>(0);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      setUseWebSpeech(!!SpeechRecognition);
      
      if (SpeechRecognition) {
        const recognition = new SpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = 'en-US';

        recognition.onresult = (event: any) => {
          let interim = '';
          let final = '';

          for (let i = event.resultIndex; i < event.results.length; i++) {
            const result = event.results[i];
            if (result.isFinal) {
              final += result[0].transcript + ' ';
            } else {
              interim += result[0].transcript;
            }
          }

          if (final) {
            setTranscript((prev) => prev + final);
          }
          setInterimTranscript(interim);
        };

        recognition.onerror = (event: any) => {
          console.error('Speech recognition error:', event.error);
          setError('Speech recognition error: ' + event.error);
        };

        recognitionRef.current = recognition;
      }
    }

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, []);

  const startRecording = async () => {
    setError(null);
    setTranscript('');
    setInterimTranscript('');
    startTimeRef.current = Date.now();

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      
      if (useWebSpeech && recognitionRef.current) {
        recognitionRef.current.start();
      }

      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (err) {
      console.error('Error starting recording:', err);
      setError('Failed to access microphone. Please ensure microphone permissions are granted.');
    }
  };

  const stopRecording = async () => {
    setIsRecording(false);
    const duration = (Date.now() - startTimeRef.current) / 1000;

    if (recognitionRef.current && useWebSpeech) {
      recognitionRef.current.stop();
    }

    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());

      const finalTranscript = transcript + interimTranscript;
      
      if (finalTranscript.trim()) {
        onTranscriptionComplete(finalTranscript.trim(), duration);
        setTranscript('');
        setInterimTranscript('');
      } else if (audioChunksRef.current.length > 0 && !useWebSpeech) {
        setIsProcessing(true);
        
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/wav' });
        const formData = new FormData();
        formData.append('audio', audioBlob, 'recording.wav');

        try {
          const response = await fetch('/api/transcribe', {
            method: 'POST',
            body: formData,
          });

          if (!response.ok) {
            throw new Error('Transcription failed');
          }

          const data = await response.json();
          onTranscriptionComplete(data.text, duration);
        } catch (err) {
          console.error('Error transcribing:', err);
          setError('Failed to transcribe audio. Using Gemini API may require an API key.');
        } finally {
          setIsProcessing(false);
        }
      }

      audioChunksRef.current = [];
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <h2 className="text-2xl font-bold mb-4">Real-time Speech Transcription</h2>
      
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}

      <div className="mb-4">
        <button
          onClick={isRecording ? stopRecording : startRecording}
          disabled={isProcessing}
          className={`px-6 py-3 rounded-lg font-semibold text-white transition-colors ${
            isRecording
              ? 'bg-red-500 hover:bg-red-600'
              : isProcessing
              ? 'bg-gray-400 cursor-not-allowed'
              : 'bg-blue-500 hover:bg-blue-600'
          }`}
        >
          {isProcessing ? 'Processing...' : isRecording ? 'Stop Recording' : 'Start Recording'}
        </button>
        
        {isRecording && (
          <span className="ml-4 text-red-500 animate-pulse">● Recording...</span>
        )}
      </div>

      {(transcript || interimTranscript) && (
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
          <h3 className="text-lg font-semibold mb-2">Live Transcript:</h3>
          <p className="text-gray-800">
            {transcript}
            <span className="text-gray-500 italic">{interimTranscript}</span>
          </p>
        </div>
      )}

      <div className="mt-4 text-sm text-gray-600">
        <p>
          {useWebSpeech ? (
            <span className="text-green-600">✓ Using browser Web Speech API for real-time transcription</span>
          ) : (
            <span className="text-orange-600">⚠ Browser Web Speech API not available. Will use Gemini API (requires API key)</span>
          )}
        </p>
        <p className="mt-2">
          <strong>Hinglish Support:</strong> The system can handle mixed Hindi and English speech.
        </p>
      </div>
    </div>
  );
}
