# Hinglish Speech to Text

A web app that turns speech into text in real time, with support for Hindi, English and Hinglish (mixed Hindi and English). Every transcription is saved, and a dashboard lets you view, search, edit and delete past transcriptions.

**Live app:** https://hinglish-speech-to-text.vercel.app

## Features

- Live transcription while you speak, with a language selector (Hindi by default, plus English and others)
- Recognition restarts automatically on pauses, and the final words are captured before saving
- Optional Google Gemini transcription for more accurate Hinglish and for browsers without built-in speech recognition
- Accounts with email and password. Each person only sees their own transcriptions
- Dashboard with create, read, update, delete and search for saved transcriptions
- Manual entry of transcriptions
- Responsive interface

## Tech Stack

- **Frontend:** Next.js (App Router), React, TypeScript, Tailwind CSS
- **Backend:** Next.js API routes
- **Database:** PostgreSQL with Prisma ORM
- **Speech:** Web Speech API, with Google Gemini as an optional engine
- **Auth:** Better Auth (email and password, sessions stored in Postgres)
- **Testing:** Vitest and React Testing Library

## Accounts

Copy `.env.example` to `.env`. Set `DATABASE_URL`, `DIRECT_URL`, and a `BETTER_AUTH_SECRET` of at least 32 characters (`openssl rand -base64 32`). For local development set `BETTER_AUTH_URL=http://localhost:3000`. In production set `BETTER_AUTH_URL` to the public site URL.

Then create the tables and start the app:

```bash
npx prisma db push
npm run dev
```

Open the app, create an account, and sign in. Transcriptions are stored against that account.

## Project Structure

```
app/
  api/auth/             Sign-in, sign-up, and session endpoints
  api/transcriptions/   REST endpoints for transcription CRUD
  api/transcribe/       Audio transcription with Gemini
  sign-in/              Sign-in page
  sign-up/              Sign-up page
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
