'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { isUnauthorized } from '@/lib/is-unauthorized';

interface AddTranscriptionFormProps {
  onAdd: () => void;
}

export default function AddTranscriptionForm({ onAdd }: AddTranscriptionFormProps) {
  const [text, setText] = useState('');
  const [language, setLanguage] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;

    setIsSubmitting(true);
    try {
      const response = await fetch('/api/transcriptions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text: text.trim(),
          language: language || null,
        }),
      });

      if (isUnauthorized(response)) {
        router.push('/sign-in');
        return;
      }
      if (!response.ok) throw new Error('Failed to create transcription');

      setText('');
      setLanguage('');
      setIsOpen(false);
      onAdd();
    } catch (err) {
      console.error('Error creating transcription:', err);
      alert('Failed to create transcription');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full px-6 py-3 bg-green-500 text-white font-semibold rounded-lg hover:bg-green-600 transition-colors"
      >
        {isOpen ? 'Cancel' : '+ Add Manual Transcription'}
      </button>

      {isOpen && (
        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label htmlFor="text" className="block text-sm font-medium text-gray-700 mb-2">
              Transcription Text *
            </label>
            <textarea
              id="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              required
              rows={4}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
              placeholder="Enter transcription text here..."
            />
          </div>

          <div>
            <label htmlFor="language" className="block text-sm font-medium text-gray-700 mb-2">
              Language (optional)
            </label>
            <input
              id="language"
              type="text"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
              placeholder="e.g., English, Hindi, Hinglish"
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting || !text.trim()}
            className={`w-full px-6 py-3 rounded-lg font-semibold text-white transition-colors ${
              isSubmitting || !text.trim()
                ? 'bg-gray-400 cursor-not-allowed'
                : 'bg-green-500 hover:bg-green-600'
            }`}
          >
            {isSubmitting ? 'Adding...' : 'Add Transcription'}
          </button>
        </form>
      )}
    </div>
  );
}
