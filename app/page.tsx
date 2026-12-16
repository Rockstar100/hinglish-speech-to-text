'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import VoiceRecorder from '@/components/VoiceRecorder';
import TranscriptionList from '@/components/TranscriptionList';
import AddTranscriptionForm from '@/components/AddTranscriptionForm';
import AccountBar from '@/components/AccountBar';
import { isUnauthorized } from '@/lib/is-unauthorized';

export default function Home() {
  const [refreshKey, setRefreshKey] = useState(0);
  const router = useRouter();

  const handleTranscriptionComplete = async (
    text: string,
    duration: number,
    language: string
  ): Promise<boolean> => {
    try {
      const response = await fetch('/api/transcriptions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text,
          duration,
          language,
        }),
      });

      if (isUnauthorized(response)) {
        router.push('/sign-in');
        return false;
      }
      if (!response.ok) throw new Error('Failed to save transcription');

      setRefreshKey(prev => prev + 1);
      return true;
    } catch (err) {
      console.error('Error saving transcription:', err);
      return false;
    }
  };

  const handleManualAdd = () => {
    setRefreshKey(prev => prev + 1);
  };

  return (
    <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="container mx-auto px-4 py-8">
        <header className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-800 mb-2">
            Speech to Text Transcription
          </h1>
          <p className="text-gray-600">
            Real-time multilingual transcription with Hinglish support
          </p>
          <AccountBar />
        </header>

        <div className="max-w-6xl mx-auto space-y-6">
          <VoiceRecorder onTranscriptionComplete={handleTranscriptionComplete} />
          
          <AddTranscriptionForm onAdd={handleManualAdd} />
          
          <TranscriptionList refresh={refreshKey} />
        </div>

        <footer className="text-center mt-12 text-gray-600 text-sm">
          <p>
            Built with Next.js, TypeScript, PostgreSQL, and Gemini AI
          </p>
          <p className="mt-2">
            Supports real-time transcription of mixed Hindi and English speech
          </p>
        </footer>
      </div>
    </main>
  );
}
