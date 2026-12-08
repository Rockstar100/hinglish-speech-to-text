# Speech to Text Transcription App

A real-time, multilingual speech-to-text web application with support for Hinglish (mixed Hindi and English) transcription. Built as a take-home assignment for Procurev's Full Stack Generative AI Engineer role.

## 🌟 Features

- **Real-time Transcription**: Live speech-to-text conversion with instant feedback
- **Multilingual Support**: Handles Hinglish (code-mixed Hindi and English) speech
- **Dashboard**: Complete CRUD operations for managing transcription history
- **Search Functionality**: Search through past transcriptions
- **Dual Transcription Modes**:
  - Browser Web Speech API for real-time, client-side transcription (free, works in Chrome/Edge)
  - Google Gemini AI API fallback for advanced transcription (requires API key)
- **Modern UI**: Clean, responsive design with Tailwind CSS

## 🏗️ Architecture

### Tech Stack

- **Frontend**: Next.js 16 (App Router), React 19, TypeScript
- **Styling**: Tailwind CSS
- **Backend**: Next.js API Routes (serverless functions)
- **Database**: PostgreSQL with Prisma ORM v5
- **AI/ML**: Google Generative AI (Gemini) for transcription
- **Testing**: Vitest with React Testing Library

### Project Structure

```
├── app/
│   ├── api/
│   │   ├── transcriptions/      # CRUD API endpoints
│   │   │   ├── route.ts         # GET (list), POST (create)
│   │   │   └── [id]/route.ts    # GET, PUT, DELETE by ID
│   │   └── transcribe/          # Gemini AI transcription endpoint
│   │       └── route.ts
│   ├── page.tsx                 # Main application page
│   └── globals.css              # Global styles
├── components/
│   ├── VoiceRecorder.tsx        # Real-time recording & transcription
│   ├── TranscriptionList.tsx    # History with CRUD operations
│   └── AddTranscriptionForm.tsx # Manual transcription entry
├── lib/
│   ├── prisma.ts                # Prisma client singleton
│   └── gemini.ts                # Gemini AI integration
├── prisma/
│   └── schema.prisma            # Database schema
└── test/
    ├── api.test.ts              # API route tests
    └── setup.ts                 # Test configuration
```

### Database Schema

```prisma
model Transcription {
  id          String   @id @default(cuid())
  text        String
  language    String?
  duration    Float?
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
}
```

## 🚀 Setup Instructions

### Prerequisites

- Node.js 18+ (recommended: 20+)
- PostgreSQL database (local or hosted like Neon, Supabase)
- Google Gemini API key (optional, for AI transcription fallback)

### Installation

1. **Clone the repository**:
   ```bash
   git clone <repository-url>
   cd <repository-name>
   ```

2. **Install dependencies**:
   ```bash
   npm install --legacy-peer-deps
   ```

3. **Set up environment variables**:
   
   Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```

   Update `.env` with your credentials:
   ```env
   DATABASE_URL="postgresql://user:password@host:5432/database?schema=public"
   GEMINI_API_KEY="your-gemini-api-key-here"  # Optional
   ```

   **Environment Variables**:
   - `DATABASE_URL`: PostgreSQL connection string
     - Format: `postgresql://[user]:[password]@[host]:[port]/[database]?schema=public`
     - Example for Neon: `postgresql://user:pass@ep-xxx.us-east-1.aws.neon.tech/neondb?sslmode=require`
   - `GEMINI_API_KEY` (Optional): Google Gemini API key
     - Get one at: https://makersuite.google.com/app/apikey
     - Only needed if browser Web Speech API is unavailable

4. **Set up the database**:
   ```bash
   # Push the schema to your database
   npm run db:push

   # Generate Prisma Client
   npm run db:generate
   ```

5. **Run the development server**:
   ```bash
   npm run dev
   ```

6. **Open the app**:
   
   Navigate to [http://localhost:3000](http://localhost:3000)

### Running Tests

```bash
# Run tests once
npm test

# Run tests in watch mode
npm run test:watch
```

## 🎯 Usage

### Real-time Transcription

1. Click **"Start Recording"** to begin capturing audio
2. Speak naturally in English, Hindi, or mixed (Hinglish)
3. See live transcription appear as you speak (if Web Speech API is available)
4. Click **"Stop Recording"** to finish and save the transcription

### Manual Transcription

1. Click **"+ Add Manual Transcription"**
2. Enter the text and optional language
3. Click **"Add Transcription"** to save

### Managing Transcriptions

- **Search**: Use the search box to filter transcriptions by content
- **Edit**: Click "Edit" on any transcription to modify the text
- **Delete**: Click "Delete" to remove a transcription (with confirmation)

## 🌐 Hinglish Support

### How It Works

The application handles code-mixed Hindi-English (Hinglish) speech through two approaches:

1. **Browser Web Speech API** (Chrome/Edge):
   - Uses `lang: 'en-US'` with continuous recognition
   - Handles mixed Hindi-English reasonably well for common phrases
   - Completely client-side, no API key needed

2. **Google Gemini AI** (Fallback):
   - Advanced multilingual transcription
   - Explicitly instructed to preserve both Hindi and English in mixed speech
   - Requires API key

### Trade-offs

**Web Speech API**:
- ✅ Free, no API calls
- ✅ Real-time, instant results
- ✅ Works offline after page load
- ❌ Limited browser support (Chrome, Edge, Safari)
- ❌ Less accurate for complex Hinglish mixing

**Gemini AI**:
- ✅ Better accuracy for mixed languages
- ✅ Works in any browser
- ✅ Handles more complex linguistic mixing
- ❌ Requires API key and network
- ❌ Slight latency for processing
- ❌ API costs (though Gemini has free tier)

## 📊 Testing

The application includes comprehensive API tests covering:

- GET all transcriptions
- GET transcriptions with search filtering
- POST create new transcription
- GET transcription by ID
- PUT update transcription
- DELETE transcription
- Error handling (404s, validation errors)

**Test Coverage**:
- API route handlers
- Database operations (mocked)
- Error scenarios
- Input validation

## 🚢 Deployment

### Vercel Deployment (Recommended)

1. **Push to GitHub** (see Publishing section below)

2. **Import to Vercel**:
   - Go to [vercel.com](https://vercel.com)
   - Click "New Project"
   - Import your GitHub repository
   - Vercel auto-detects Next.js

3. **Configure Environment Variables**:
   - In Vercel project settings, add:
     - `DATABASE_URL`: Your PostgreSQL connection string
     - `GEMINI_API_KEY`: (Optional) Your Gemini API key

4. **Deploy**:
   - Vercel automatically deploys on every push to main
   - Database migrations run automatically via `prisma generate` in build

### Database Hosting Options

- **Neon** (Recommended): https://neon.tech - Free tier, serverless Postgres
- **Supabase**: https://supabase.com - Free tier with generous limits
- **Railway**: https://railway.app - Easy setup, free tier
- **Vercel Postgres**: Built-in option if using Vercel

### Deployment Checklist

- ✅ Database created and URL in environment variables
- ✅ `prisma generate` runs in build (automatic with npm postinstall)
- ✅ Environment variables set in hosting platform
- ✅ Build succeeds locally with `npm run build`
- ✅ Tests pass with `npm test`

## 🔄 What's Next / Future Improvements

1. **Enhanced Transcription**:
   - WebSocket support for true streaming with Gemini Live API
   - Language detection and automatic switching
   - Support for more Indian languages (Tamil, Telugu, Bengali, etc.)

2. **Features**:
   - Export transcriptions (JSON, CSV, TXT)
   - Transcription statistics and analytics
   - Audio file upload for batch transcription
   - User authentication and multi-user support
   - Share transcriptions via links

3. **Technical Improvements**:
   - Add database connection pooling for production
   - Implement rate limiting on API routes
   - Add E2E tests with Playwright
   - Progressive Web App (PWA) support for offline use
   - Audio waveform visualization during recording

4. **Performance**:
   - Implement pagination for transcription list
   - Add database indexing for search queries
   - Cache transcriptions on client side
   - Optimize bundle size

## 📝 Development Notes

### Key Design Decisions

1. **Prisma ORM**: Chosen for type-safety, easy migrations, and excellent Next.js integration
2. **Dual Transcription Strategy**: Web Speech API for instant feedback, Gemini as powerful fallback
3. **Client-side Recording**: MediaRecorder API for cross-browser audio capture
4. **Server Components + Client Components**: Optimal balance between SSR and interactivity
5. **Vitest over Jest**: Faster, modern testing with native ESM support

### Known Limitations

- Web Speech API requires HTTPS in production (handled automatically by Vercel)
- Microphone permissions must be granted by user
- Large transcriptions may need pagination (currently loads all)
- Gemini API has rate limits on free tier (15 RPM)

## 🧪 Testing the App Locally

1. Ensure PostgreSQL is running and DATABASE_URL is set
2. Run `npm run db:push` to create tables
3. Start dev server: `npm run dev`
4. Open browser to `http://localhost:3000`
5. Grant microphone permissions when prompted
6. Test recording, manual entry, search, edit, and delete

## 📄 License

This project is built as a take-home assignment and is provided as-is for evaluation purposes.

## 👤 Author

**Parveen Jaiswal**
- Full Stack Developer
- Specializing in TypeScript, Next.js, Node.js, and PostgreSQL

---

## 📦 Publishing to GitHub

Since this is currently an Origin repository draft, to publish it to GitHub:

1. **Publish the Origin repo** (if needed):
   ```bash
   # This step is handled by the agent or manually in Origin settings
   ```

2. **Create a GitHub repository**:
   - Go to https://github.com/new
   - Create a new repository (e.g., `speech-to-text-hinglish`)
   - Don't initialize with README (we already have one)

3. **Push to GitHub**:
   ```bash
   git remote add github https://github.com/yourusername/speech-to-text-hinglish.git
   git push -u github main
   ```

Alternatively, ask the agent/admin to migrate this Origin repository to GitHub.

---

**Built with ❤️ for Procurev's Full Stack Generative AI Engineer Role**
