# Deployment Guide

This guide walks you through deploying the Speech-to-Text Transcription app to production.

## Prerequisites

Before deploying, ensure you have:

1. ✅ All tests passing locally (`npm test`)
2. ✅ Application builds successfully (`npm run build`)
3. ✅ A PostgreSQL database (Neon, Supabase, or similar)
4. ✅ (Optional) Google Gemini API key

## Option 1: Deploy to Vercel (Recommended)

Vercel is the easiest way to deploy Next.js applications.

### Step 1: Prepare Your Repository

The code is currently in an Origin repository. To deploy on Vercel and meet the GitHub requirement:

**Option A: Push to GitHub**
1. Create a new repository on GitHub: https://github.com/new
2. Name it something like `speech-to-text-hinglish`
3. Don't initialize with README (we already have one)
4. Add GitHub as a remote:
   ```bash
   git remote add github https://github.com/YOUR_USERNAME/speech-to-text-hinglish.git
   git push -u github main
   ```

**Option B: Import from Origin**
1. If your Origin repository is public, you can import it directly in Vercel
2. Use the Origin repository URL: `https://origin.cursor.com/git/parveen27/tmp-62095a8705c5243e.git`

### Step 2: Set Up PostgreSQL Database

We recommend **Neon** for its generous free tier and serverless architecture:

1. Go to https://neon.tech
2. Sign up and create a new project
3. Create a database called `transcription_db`
4. Copy the connection string (it looks like):
   ```
   postgresql://user:pass@ep-xxx.us-east-1.aws.neon.tech/transcription_db?sslmode=require
   ```

**Alternative Database Providers:**
- **Supabase**: https://supabase.com (Free tier: 500MB, 2 CPU hours/day)
- **Railway**: https://railway.app (Free tier: $5 credit/month)
- **Vercel Postgres**: Built into Vercel (Paid)

### Step 3: Deploy on Vercel

1. **Go to Vercel**:
   - Visit https://vercel.com
   - Sign up or log in with your GitHub account

2. **Import Your Project**:
   - Click "New Project"
   - Import your GitHub repository (or paste Origin URL)
   - Vercel auto-detects Next.js

3. **Configure Environment Variables**:
   
   In the "Environment Variables" section, add:
   
   | Name | Value | Required |
   |------|-------|----------|
   | `DATABASE_URL` | Your PostgreSQL connection string | Yes |
   | `GEMINI_API_KEY` | Your Gemini API key from https://makersuite.google.com/app/apikey | Optional |

   **Important**: Make sure to add these for all environments (Production, Preview, Development)

4. **Deploy**:
   - Click "Deploy"
   - Wait 2-3 minutes for the build to complete
   - Vercel will automatically run `prisma generate` during the build

5. **Initialize Database**:
   
   After deployment, you need to push the database schema:
   
   ```bash
   # Using Vercel CLI (install with: npm i -g vercel)
   vercel login
   vercel link
   vercel env pull .env.local
   npx prisma db push
   ```
   
   **Or** use the Vercel dashboard:
   - Go to your project → Settings → Environment Variables
   - Add `DATABASE_URL` to all environments
   - Redeploy the project

6. **Access Your App**:
   - Vercel provides a URL like: `https://your-app.vercel.app`
   - Test the transcription features
   - Share this URL in your assignment submission

### Step 4: Verify Deployment

Test these features on your live site:

- [ ] Homepage loads correctly
- [ ] "Start Recording" button works (grants microphone permission)
- [ ] Real-time transcription works (browser Web Speech API)
- [ ] Transcriptions are saved to database
- [ ] Dashboard lists all transcriptions
- [ ] Search functionality works
- [ ] Edit and delete operations work
- [ ] Manual transcription addition works

### Troubleshooting Vercel Deployment

**Build fails with "Cannot find module '@prisma/client'":**
- Ensure `@prisma/client` is in `dependencies` (not `devDependencies`)
- Prisma should auto-generate during build

**Database connection errors:**
- Verify `DATABASE_URL` is set correctly in Vercel environment variables
- Check that your database allows connections from Vercel's IP ranges
- Neon and Supabase work out-of-the-box with Vercel

**"Database not initialized" errors:**
- Run `npx prisma db push` after deployment
- Or use Vercel CLI: `vercel env pull && npx prisma db push`

**Microphone not working:**
- Web Speech API and getUserMedia require HTTPS
- Vercel automatically provides HTTPS (even for free tier)
- Some browsers don't support Web Speech API (use Gemini fallback)

## Option 2: Deploy to Other Platforms

### Netlify

1. Install Netlify CLI: `npm install -g netlify-cli`
2. Build the app: `npm run build`
3. Deploy: `netlify deploy --prod`
4. Set environment variables in Netlify dashboard

### Railway

1. Install Railway CLI: `npm install -g @railway/cli`
2. Login: `railway login`
3. Create project: `railway init`
4. Deploy: `railway up`
5. Set environment variables: `railway variables set DATABASE_URL=...`

### Docker + Any Cloud

```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install --legacy-peer-deps
COPY . .
RUN npm run build
CMD ["npm", "start"]
```

## Option 3: Self-Hosted

### Requirements
- Node.js 20+
- PostgreSQL instance
- Reverse proxy (Nginx/Caddy) with SSL

### Steps

1. **Set up the server**:
   ```bash
   # Clone repository
   git clone <your-repo-url>
   cd <repo-name>
   
   # Install dependencies
   npm install --legacy-peer-deps
   
   # Set environment variables
   cp .env.example .env
   # Edit .env with your DATABASE_URL and GEMINI_API_KEY
   
   # Initialize database
   npm run db:push
   
   # Build the application
   npm run build
   
   # Start production server
   npm start
   ```

2. **Configure Nginx** (example):
   ```nginx
   server {
       listen 443 ssl http2;
       server_name yourdomain.com;
       
       ssl_certificate /path/to/cert.pem;
       ssl_certificate_key /path/to/key.pem;
       
       location / {
           proxy_pass http://localhost:3000;
           proxy_http_version 1.1;
           proxy_set_header Upgrade $http_upgrade;
           proxy_set_header Connection 'upgrade';
           proxy_set_header Host $host;
           proxy_cache_bypass $http_upgrade;
       }
   }
   ```

3. **Use PM2 for process management**:
   ```bash
   npm install -g pm2
   pm2 start npm --name "transcription-app" -- start
   pm2 save
   pm2 startup
   ```

## Post-Deployment Checklist

After deploying, verify:

- [ ] Application is accessible via HTTPS
- [ ] Database connection works
- [ ] Microphone permissions can be granted
- [ ] Transcriptions are saved and retrieved correctly
- [ ] Search functionality works
- [ ] All CRUD operations (Create, Read, Update, Delete) work
- [ ] Error handling works (try with invalid data)
- [ ] Mobile responsiveness (test on phone)

## Monitoring & Maintenance

### Recommended Monitoring

- **Vercel Analytics**: Built-in, free
- **Sentry**: Error tracking (https://sentry.io)
- **LogRocket**: Session replay for debugging user issues

### Database Backups

- **Neon**: Automatic backups with point-in-time recovery
- **Supabase**: Daily backups on free tier
- Manual: Use `pg_dump` for PostgreSQL backups

### Scaling Considerations

As usage grows:

1. **Database**: 
   - Add indexes on frequently queried fields
   - Consider connection pooling (PgBouncer)
   - Monitor query performance

2. **API**:
   - Implement rate limiting
   - Add caching for read-heavy operations
   - Consider pagination for large lists

3. **Storage**:
   - For audio files, consider S3/Cloudflare R2
   - Implement cleanup for old transcriptions

## Cost Estimates

### Free Tier (Suitable for assignment/demo)
- **Vercel**: Free (hobby plan)
- **Neon**: Free (3 GB storage, 20 GB transfer)
- **Gemini API**: Free tier (15 requests/min)
- **Total**: $0/month

### Production (Small scale)
- **Vercel Pro**: $20/month
- **Neon Scale**: $19/month (10 GB storage)
- **Gemini API**: Pay-as-you-go (or use Web Speech API)
- **Total**: ~$40-50/month

## Support

If you encounter issues:

1. Check the logs:
   - Vercel: Project → Deployments → View logs
   - Local: Check terminal output
   
2. Database issues:
   - Verify connection string
   - Check database provider status page
   
3. API issues:
   - Verify GEMINI_API_KEY is set
   - Check API quota limits

## Next Steps After Deployment

1. **Share the links**:
   - GitHub repository URL
   - Live deployment URL (e.g., https://your-app.vercel.app)

2. **Test thoroughly**:
   - Try different browsers
   - Test on mobile devices
   - Verify Hinglish transcription works

3. **Document issues**:
   - Note any limitations discovered
   - Document browser compatibility

---

**Deployment Checklist for Submission:**

- [ ] Code pushed to GitHub
- [ ] Application deployed and accessible via HTTPS
- [ ] Database initialized with schema
- [ ] Environment variables configured
- [ ] All features tested on live site
- [ ] GitHub repository link ready
- [ ] Live deployment link ready
- [ ] README.md up to date with accurate instructions

**Estimated Deployment Time**: 15-30 minutes (first time)

Good luck with your deployment! 🚀
