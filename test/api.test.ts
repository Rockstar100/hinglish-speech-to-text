import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';
import { GET, POST } from '@/app/api/transcriptions/route';
import { GET as getById, PUT, DELETE } from '@/app/api/transcriptions/[id]/route';

vi.mock('@/lib/prisma', () => ({
  prisma: {
    transcription: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
  },
}));

vi.mock('@/lib/session', () => ({
  requireUser: vi.fn(async () => ({
    id: 'user-1',
    email: 'ada@example.com',
    name: 'Ada',
  })),
}));

const { prisma } = await import('@/lib/prisma');
const { requireUser } = await import('@/lib/session');

const user = { id: 'user-1', email: 'ada@example.com', name: 'Ada' };

describe('Transcriptions API', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(requireUser).mockResolvedValue(user);
  });

  describe('GET /api/transcriptions', () => {
    it('should return all transcriptions', async () => {
      const now = new Date();
      const mockTranscriptions = [
        {
          id: '1',
          text: 'Hello world',
          language: 'English',
          duration: 2.5,
          createdAt: now,
          updatedAt: now,
          userId: 'user-1',
        },
      ];

      vi.mocked(prisma.transcription.findMany).mockResolvedValue(mockTranscriptions);

      const request = new NextRequest('http://localhost:3000/api/transcriptions');
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data[0]).toMatchObject({
        id: '1',
        text: 'Hello world',
        language: 'English',
        duration: 2.5,
      });
      expect(prisma.transcription.findMany).toHaveBeenCalledWith({
        where: { userId: 'user-1' },
        orderBy: { createdAt: 'desc' },
      });
    });

    it('should filter transcriptions by search query', async () => {
      const now = new Date();
      const mockTranscriptions = [
        {
          id: '1',
          text: 'Hello world',
          language: 'English',
          duration: 2.5,
          createdAt: now,
          updatedAt: now,
          userId: 'user-1',
        },
      ];

      vi.mocked(prisma.transcription.findMany).mockResolvedValue(mockTranscriptions);

      const request = new NextRequest('http://localhost:3000/api/transcriptions?search=hello');
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data[0]).toMatchObject({
        id: '1',
        text: 'Hello world',
        language: 'English',
        duration: 2.5,
      });
      expect(prisma.transcription.findMany).toHaveBeenCalledWith({
        where: {
          userId: 'user-1',
          text: {
            contains: 'hello',
            mode: 'insensitive',
          },
        },
        orderBy: { createdAt: 'desc' },
      });
    });
  });

  describe('POST /api/transcriptions', () => {
    it('should create a new transcription', async () => {
      const now = new Date();
      const newTranscription = {
        id: '1',
        text: 'Test transcription',
        language: 'English',
        duration: 3.0,
        createdAt: now,
        updatedAt: now,
        userId: 'user-1',
      };

      vi.mocked(prisma.transcription.create).mockResolvedValue(newTranscription);

      const request = new NextRequest('http://localhost:3000/api/transcriptions', {
        method: 'POST',
        body: JSON.stringify({
          text: 'Test transcription',
          language: 'English',
          duration: 3.0,
        }),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(201);
      expect(data).toMatchObject({
        id: '1',
        text: 'Test transcription',
        language: 'English',
        duration: 3.0,
      });
      expect(prisma.transcription.create).toHaveBeenCalledWith({
        data: {
          text: 'Test transcription',
          language: 'English',
          duration: 3.0,
          userId: 'user-1',
        },
      });
    });

    it('should return 400 if text is missing', async () => {
      const request = new NextRequest('http://localhost:3000/api/transcriptions', {
        method: 'POST',
        body: JSON.stringify({}),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toBe('Text is required');
    });

    it('returns 401 when there is no session', async () => {
      vi.mocked(requireUser).mockResolvedValueOnce(null);
      const request = new NextRequest('http://localhost:3000/api/transcriptions');
      const response = await GET(request);
      expect(response.status).toBe(401);
    });
  });

  describe('GET /api/transcriptions/[id]', () => {
    it('should return a specific transcription', async () => {
      const now = new Date();
      const mockTranscription = {
        id: '1',
        text: 'Test',
        language: 'English',
        duration: 2.0,
        createdAt: now,
        updatedAt: now,
        userId: 'user-1',
      };

      vi.mocked(prisma.transcription.findFirst).mockResolvedValue(mockTranscription);

      const request = new NextRequest('http://localhost:3000/api/transcriptions/1');
      const params = Promise.resolve({ id: '1' });
      const response = await getById(request, { params });
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toMatchObject({
        id: '1',
        text: 'Test',
        language: 'English',
        duration: 2.0,
      });
    });

    it('should return 404 if transcription not found', async () => {
      vi.mocked(prisma.transcription.findFirst).mockResolvedValue(null);

      const request = new NextRequest('http://localhost:3000/api/transcriptions/999');
      const params = Promise.resolve({ id: '999' });
      const response = await getById(request, { params });
      const data = await response.json();

      expect(response.status).toBe(404);
      expect(data.error).toBe('Transcription not found');
    });
  });

  describe('PUT /api/transcriptions/[id]', () => {
    it('should update a transcription', async () => {
      const now = new Date();
      const updatedTranscription = {
        id: '1',
        text: 'Updated text',
        language: 'English',
        duration: 2.0,
        createdAt: now,
        updatedAt: now,
        userId: 'user-1',
      };

      vi.mocked(prisma.transcription.findFirst).mockResolvedValue(updatedTranscription);
      vi.mocked(prisma.transcription.update).mockResolvedValue(updatedTranscription);

      const request = new NextRequest('http://localhost:3000/api/transcriptions/1', {
        method: 'PUT',
        body: JSON.stringify({ text: 'Updated text' }),
      });

      const params = Promise.resolve({ id: '1' });
      const response = await PUT(request, { params });
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toMatchObject({
        id: '1',
        text: 'Updated text',
        language: 'English',
        duration: 2.0,
      });
    });

    it('should return 400 if text is missing', async () => {
      const request = new NextRequest('http://localhost:3000/api/transcriptions/1', {
        method: 'PUT',
        body: JSON.stringify({}),
      });

      const params = Promise.resolve({ id: '1' });
      const response = await PUT(request, { params });
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toBe('Text is required');
    });
  });

  describe('DELETE /api/transcriptions/[id]', () => {
    it('should delete a transcription', async () => {
      const existing = {
        id: '1',
        text: 'Test',
        language: null,
        duration: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        userId: 'user-1',
      };
      vi.mocked(prisma.transcription.findFirst).mockResolvedValue(existing);
      vi.mocked(prisma.transcription.delete).mockResolvedValue(existing);

      const request = new NextRequest('http://localhost:3000/api/transcriptions/1', {
        method: 'DELETE',
      });

      const params = Promise.resolve({ id: '1' });
      const response = await DELETE(request, { params });
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
    });
  });
});
