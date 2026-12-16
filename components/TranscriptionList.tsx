'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { formatDistanceToNow } from 'date-fns';
import { isUnauthorized } from '@/lib/is-unauthorized';

interface Transcription {
  id: string;
  text: string;
  language: string | null;
  duration: number | null;
  createdAt: string;
  updatedAt: string;
}

interface TranscriptionListProps {
  refresh: number;
}

export default function TranscriptionList({ refresh }: TranscriptionListProps) {
  const [transcriptions, setTranscriptions] = useState<Transcription[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const fetchTranscriptions = useCallback(async () => {
    try {
      setLoading(true);
      const url = search
        ? `/api/transcriptions?search=${encodeURIComponent(search)}`
        : '/api/transcriptions';
      
      const response = await fetch(url);
      if (isUnauthorized(response)) {
        router.push('/sign-in');
        return;
      }
      if (!response.ok) throw new Error('Failed to fetch transcriptions');
      
      const data = await response.json();
      setTranscriptions(data);
      setError(null);
    } catch (err) {
      console.error('Error fetching transcriptions:', err);
      setError('Failed to load transcriptions');
    } finally {
      setLoading(false);
    }
  }, [router, search]);

  useEffect(() => {
    // The request updates loading and list state after the network response.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loading flag is set when a fetch starts
    fetchTranscriptions();
  }, [fetchTranscriptions, refresh]);

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this transcription?')) return;

    try {
      const response = await fetch(`/api/transcriptions/${id}`, {
        method: 'DELETE',
      });

      if (isUnauthorized(response)) {
        router.push('/sign-in');
        return;
      }
      if (!response.ok) throw new Error('Failed to delete transcription');
      
      setTranscriptions(transcriptions.filter(t => t.id !== id));
    } catch (err) {
      console.error('Error deleting transcription:', err);
      alert('Failed to delete transcription');
    }
  };

  const handleEdit = (transcription: Transcription) => {
    setEditingId(transcription.id);
    setEditText(transcription.text);
  };

  const handleSaveEdit = async (id: string) => {
    try {
      const response = await fetch(`/api/transcriptions/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ text: editText }),
      });

      if (isUnauthorized(response)) {
        router.push('/sign-in');
        return;
      }
      if (!response.ok) throw new Error('Failed to update transcription');
      
      const updated = await response.json();
      setTranscriptions(transcriptions.map(t => t.id === id ? updated : t));
      setEditingId(null);
      setEditText('');
    } catch (err) {
      console.error('Error updating transcription:', err);
      alert('Failed to update transcription');
    }
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditText('');
  };

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="flex justify-center items-center h-32">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold">Transcription History</h2>
        <div className="relative">
          <input
            type="text"
            placeholder="Search transcriptions..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              className="absolute right-2 top-2 text-gray-400 hover:text-gray-600"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}

      {transcriptions.length === 0 ? (
        <div className="text-center py-8 text-gray-500">
          {search ? 'No transcriptions found matching your search.' : 'No transcriptions yet. Start recording to create one!'}
        </div>
      ) : (
        <div className="space-y-4">
          {transcriptions.map((transcription) => (
            <div
              key={transcription.id}
              className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow"
            >
              {editingId === transcription.id ? (
                <div>
                  <textarea
                    value={editText}
                    onChange={(e) => setEditText(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    rows={3}
                  />
                  <div className="flex gap-2 mt-2">
                    <button
                      onClick={() => handleSaveEdit(transcription.id)}
                      className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
                    >
                      Save
                    </button>
                    <button
                      onClick={handleCancelEdit}
                      className="px-4 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <p className="text-gray-800 mb-3">{transcription.text}</p>
                  <div className="flex justify-between items-center text-sm text-gray-500">
                    <div className="flex gap-4">
                      <span>
                        {formatDistanceToNow(new Date(transcription.createdAt), { addSuffix: true })}
                      </span>
                      {transcription.duration && (
                        <span>Duration: {transcription.duration.toFixed(1)}s</span>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleEdit(transcription)}
                        className="px-3 py-1 text-blue-600 hover:bg-blue-50 rounded"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(transcription.id)}
                        className="px-3 py-1 text-red-600 hover:bg-red-50 rounded"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
