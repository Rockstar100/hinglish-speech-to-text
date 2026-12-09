# Hinglish Speech to Text

A web app that turns speech into text in real time, with support for Hindi, English and Hinglish (mixed Hindi and English). Every transcription is saved, and a dashboard lets you view, search, edit and delete past transcriptions.

**Live app:** https://hinglish-speech-to-text.vercel.app

## Features

- Live transcription while you speak, with a language selector (Hindi by default, plus English and others)
- Recognition restarts automatically on pauses, and the final words are captured before saving
- Optional Google Gemini transcription for more accurate Hinglish and for browsers without built-in speech recognition
- Dashboard with create, read, update, delete and search for saved transcriptions
- Manual entry of transcriptions
- Responsive interface

## Tech Stack

- **Frontend:** Next.js (App Router), React, TypeScript, Tailwind CSS
- **Backend:** Next.js API routes
- **Database:** PostgreSQL with Prisma ORM
- **Speech:** Web Speech API, with Google Gemini as an optional engine
- **Testing:** Vitest and React Testing Library

## Project Structure

```
app/
  api/transcriptions/   REST endpoints for transcription CRUD
  api/transcribe/       Audio transcription with Gemini
  page.tsx              Main page
components/
  VoiceRecorder.tsx     Recording and live transcription
  TranscriptionList.tsx Saved transcriptions with search, edit and delete
  AddTranscriptionForm.tsx
lib/                    Prisma client, Gemini helper, WAV encoding
prisma/schema.prisma    Database schema
test/                   API and component tests
```

## Author

Parveen Jaiswal
