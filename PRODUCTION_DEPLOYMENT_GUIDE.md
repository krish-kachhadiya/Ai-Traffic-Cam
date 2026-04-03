# 🚀 AI TrafficCam - Production Deployment Guide

## 📋 **Table of Contents**

1. [Overview](#overview)
2. [Prerequisites](#prerequisites)
3. [Environment Variables Architecture](#environment-variables-architecture)
4. [Database Setup (Neon)](#database-setup-neon)
5. [Cloudinary Setup](#cloudinary-setup)
6. [Backend Deployment (Render)](#backend-deployment-render)
7. [AI Service Deployment (HuggingFace Spaces)](#ai-service-deployment-huggingface-spaces)
8. [Frontend Deployment (Vercel)](#frontend-deployment-vercel)
9. [Post-Deployment Verification](#post-deployment-verification)
10. [Troubleshooting](#troubleshooting)

---

## 🎯 **Overview**

### Deployment Stack

| Component | Platform | Purpose |
|-----------|----------|---------|
| **Frontend** | Vercel | React app hosting |
| **Backend** | Render | Node.js API server |
| **AI Service** | HuggingFace Spaces | Python FastAPI for video analysis |
| **Database** | Neon PostgreSQL | Managed PostgreSQL database |
| **Storage** | Cloudinary | Image/video evidence storage |

### 🔑 **Key Principle: Single Environment Variable Pattern**

**CRITICAL**: This project uses a **unified .env architecture** where:
- ✅ Same environment variable names work in local AND production
- ✅ No need to change API keys between environments
- ✅ Add variables once in each platform's dashboard
- ✅ Deploy by simply pushing to Git (no manual config changes)

---

## 📦 **Prerequisites**

### Required Accounts

1. **Neon** - [https://neon.tech](https://neon.tech) _(Free tier available)_
2. **Cloudinary** - [https://cloudinary.com](https://cloudinary.com) _(Free tier: 25 GB storage)_
3. **Render** - [https://render.com](https://render.com) _(Free tier available)_
4. **HuggingFace** - [https://huggingface.co](https://huggingface.co) _(Free Spaces available)_
5. **Vercel** - [https://vercel.com](https://vercel.com) _(Free tier: unlimited bandwidth)_

### Local Development Tools

```bash
# Verify installations
node --version    # v18+ required
npm --version     # v9+ required
python --version  # v3.9+ required
git --version     # v2.30+ required
```

---

## 🌍 **Environment Variables Architecture**

### How It Works

1. **Local Development**: Copy `.env.example` → `.env` with your actual values
2. **Production**: Add the SAME variable names in each platform's dashboard
3. **Zero Manual Changes**: Push code → platforms use their configured env vars

### Example Flow

```bash
# Local (.env file)
DATABASE_URL=postgresql://local-connection-string

# Production (Render dashboard)
DATABASE_URL=postgresql://production-connection-string

# Code (same everywhere)
const dbUrl = process.env.DATABASE_URL  // ✅ Works in both!
```

---

## 🗄️ **Database Setup (Neon)**

### Step 1: Create Neon Database

1. Go to [https://console.neon.tech](https://console.neon.tech)
2. Click **"New Project"**
3. Choose:
   - **Region**: Closest to your users (e.g., `ap-southeast-1` for Asia)
   - **Postgres Version**: `16`
   - **Project Name**: `ai-trafficcam-prod`

### Step 2: Get Connection String

```bash
# From Neon Dashboard → Connection Details
# Copy the "Connection string" with pooler enabled

DATABASE_URL=postgresql://user:password@host.neon.tech/dbname?sslmode=require
```

### Step 3: Run Initial Migration

```bash
# From your backend directory
cd backend

# Create .env with Neon DATABASE_URL
echo "DATABASE_URL=your-neon-connection-string" > .env

# Run migrations
npm run migrate

# Seed initial data (optional)
npm run seed
```

### Connection Pool Settings (Already Configured)

The backend is pre-configured with optimal Neon settings:
- Max connections: 20
- Min connections: 5
- SSL mode: Required
- Connection timeout: 60 seconds

**No manual changes needed!**

---

## 🖼️ **Cloudinary Setup**

### Step 1: Create Cloudinary Account

1. Sign up at [https://cloudinary.com/users/register/free](https://cloudinary.com/users/register/free)
2. Go to **Dashboard**
3. Copy credentials:

```bash
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=123456789012345
CLOUDINARY_API_SECRET=abcdefghijklmnopqrstuvwxyz12345
```

### Step 2: Configure Upload Preset (Optional)

1. Go to **Settings → Upload**
2. Enable **Unsigned uploading** (for direct browser uploads)
3. Create preset: `ai-trafficcam-evidence`

### Folder Structure (Auto-created)

```
ai-trafficcam/
├── videos/{videoId}/         # CCTV footage
├── violations/{violationId}/ # Evidence frames
├── frames/{videoId}/         # Extracted frames
└── plates/                   # License plate crops
```

---

## 🔧 **Backend Deployment (Render)**

### Step 1: Prepare Repository

```bash
# Ensure your code is pushed to GitHub
git add .
git commit -m "Production-ready configuration"
git push origin main
```

### Step 2: Create Render Web Service

1. Go to [https://dashboard.render.com](https://dashboard.render.com)
2. Click **"New +"** → **"Web Service"**
3. Connect your GitHub repository
4. Configure:

```yaml
Name: ai-trafficcam-backend
Region: Singapore (or closest to you)
Branch: main
Root Directory: backend
Environment: Node
Build Command: npm install
Start Command: npm start
Instance Type: Free (or Starter for production)
```

### Step 3: Add Environment Variables

In Render dashboard → **Environment** tab, add:

```bash
# Server
NODE_ENV=production
PORT=  # Leave empty - Render auto-sets this

# Database (from Neon)
DATABASE_URL=postgresql://user:password@host.neon.tech/dbname?sslmode=require
DB_SSL=true

# JWT Secrets (generate new ones!)
JWT_ACCESS_SECRET=<64-char-random-string>
JWT_REFRESH_SECRET=<64-char-random-string>

# AI Service (will be set after HuggingFace deployment)
AI_SERVICE_URL=https://your-username-aitraffic.hf.space
AI_SERVICE_API_KEY=your-ai-service-key

# Frontend URL (will be set after Vercel deployment)
FRONTEND_URL=https://your-app.vercel.app,http://localhost:3000

# Cloudinary
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret

# Email (Gmail)
SMTP_EMAIL=your-email@gmail.com
SMTP_APP_PASSWORD=your-16-char-app-password
EMAIL_FROM=AI TrafficCam <noreply@yourdomain.com>

# Optional
OTP_EXPIRY_MINUTES=5
RATE_LIMIT_MAX_REQUESTS=100
LOG_LEVEL=info
```

### Step 4: Generate JWT Secrets

```bash
# Run on your local machine
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
# Copy output to JWT_ACCESS_SECRET

node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
# Copy output to JWT_REFRESH_SECRET
```

### Step 5: Deploy

1. Click **"Create Web Service"**
2. Wait for build to complete (~3-5 minutes)
3. Copy your Render URL: `https://your-backend.onrender.com`

### Health Check Verification

```bash
curl https://your-backend.onrender.com/api/v1/health
# Expected: {"status":"ok","timestamp":"..."}
```

---

## 🤖 **AI Service Deployment (HuggingFace Spaces)**

### Step 1: Create HuggingFace Space

1. Go to [https://huggingface.co/spaces](https://huggingface.co/spaces)
2. Click **"Create new Space"**
3. Configure:

```yaml
Space name: ai-trafficcam-detector
License: Apache 2.0
Space SDK: Docker
Space hardware: CPU Basic (Free) or GPU T4 Small (Paid)
```

### Step 2: Prepare Dockerfile

Create `ai-service/Dockerfile` (if not exists):

```dockerfile
FROM python:3.9-slim

WORKDIR /app

# Install system dependencies
RUN apt-get update && apt-get install -y \
    ffmpeg \
    libsm6 \
    libxext6 \
    libxrender-dev \
    libgomp1 \
    libglib2.0-0 \
    && rm -rf /var/lib/apt/lists/*

# Copy requirements
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy application
COPY . .

# Create directories
RUN mkdir -p logs uploads temp data/evidence models

# Expose port
EXPOSE 7860

# HuggingFace Spaces uses port 7860
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "7860"]
```

### Step 3: Add Environment Variables (HuggingFace Settings)

Go to your Space → **Settings** → **Variables and secrets**:

```bash
# Backend Integration
BACKEND_URL=https://your-backend.onrender.com/api/v1
BACKEND_API_KEY=your-backend-internal-key
API_KEY=your-ai-service-api-key

# Environment
ENV=production
DEBUG=false
PORT=7860

# Processing
PROCESSING_TIMEOUT=600
FRAME_SAMPLE_RATE=30
CONFIDENCE_THRESHOLD=0.5

# CORS (add your Vercel URL later)
ALLOWED_ORIGINS=https://your-app.vercel.app,http://localhost:3000

# Cloudinary (optional - for evidence uploads from AI service)
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret
```

### Step 4: Push to HuggingFace

```bash
cd ai-service

# Add HuggingFace remote
git remote add hf https://huggingface.co/spaces/YOUR_USERNAME/ai-trafficcam-detector

# Push
git push hf main
```

### Step 5: Verify Deployment

```bash
curl https://your-username-aitraffic.hf.space/health
# Expected: {"status":"healthy","service":"AI TrafficCam"}
```

**Note**: Copy this URL and update `AI_SERVICE_URL` in Render backend!

---

## 🌐 **Frontend Deployment (Vercel)**

### Step 1: Connect GitHub to Vercel

1. Go to [https://vercel.com/new](https://vercel.com/new)
2. Import your GitHub repository
3. Configure project:

```yaml
Framework Preset: Vite
Root Directory: frontend
Build Command: npm run build
Output Directory: dist
Install Command: npm install
Node Version: 18.x
```

### Step 2: Add Environment Variables

In Vercel → **Project Settings** → **Environment Variables**:

```bash
# API Configuration
VITE_API_URL=https://your-backend.onrender.com/api/v1

# App Metadata
VITE_APP_NAME=AI TrafficCam
VITE_APP_VERSION=1.0.0

# Feature Flags
VITE_ENABLE_AI_ANALYSIS=true
VITE_ENABLE_DISPUTE_AI=true
VITE_ENABLE_PAYMENT=true
VITE_DEMO_MODE=false
```

### Step 3: Deploy

1. Click **"Deploy"**
2. Wait for build (~2-3 minutes)
3. Copy your Vercel URL: `https://your-app.vercel.app`

### Step 4: Update Backend CORS

Go back to **Render Backend** → **Environment Variables**:

```bash
# Update FRONTEND_URL to include Vercel domain
FRONTEND_URL=https://your-app.vercel.app,http://localhost:3000
```

Click **"Save Changes"** - Render will auto-redeploy.

### Step 5: Update AI Service CORS

Go to **HuggingFace Space** → **Settings** → **Variables**:

```bash
# Update ALLOWED_ORIGINS
ALLOWED_ORIGINS=https://your-app.vercel.app,https://your-backend.onrender.com,http://localhost:3000
```

---

## ✅ **Post-Deployment Verification**

### 1. Database Connection

```bash
# Test from Render logs
curl https://your-backend.onrender.com/api/v1/health
# Should show: "database": "connected"
```

### 2. AI Service Integration

```bash
# Test from backend
curl https://your-backend.onrender.com/api/v1/ai/health
# Should return AI service status
```

### 3. Frontend → Backend Communication

1. Open `https://your-app.vercel.app`
2. Open browser DevTools → Network tab
3. Try to register/login
4. Verify API calls go to your Render backend (not localhost!)

### 4. File Upload Test

1. Login as Police user
2. Upload a test video
3. Check Cloudinary dashboard for uploaded file
4. Verify evidence frames are stored

### 5. Full E2E Test

```bash
# Complete flow
1. Police uploads video
2. AI service processes it
3. Violations appear in dashboard
4. Citizen receives notification
5. Citizen can view evidence
```

---

## 🔍 **Troubleshooting**

### Backend Not Starting

**Symptom**: Render build fails or app crashes

**Solutions**:
```bash
# Check Render logs for missing env vars
# Ensure DATABASE_URL has ?sslmode=require
# Verify NODE_ENV=production
# Check PORT is not set (Render auto-assigns)
```

### CORS Errors

**Symptom**: Frontend shows "blocked by CORS policy"

**Solutions**:
```bash
# Verify FRONTEND_URL in Render includes exact Vercel URL
FRONTEND_URL=https://your-app.vercel.app  # No trailing slash!

# Check frontend uses correct API URL
VITE_API_URL=https://your-backend.onrender.com/api/v1

# Clear browser cache and retry
```

### AI Service Timeout

**Symptom**: Video processing takes forever or times out

**Solutions**:
```bash
# Increase timeout in backend .env (Render)
AI_SERVICE_TIMEOUT=600000  # 10 minutes

# Check HuggingFace Space is running (not sleeping)
# Upgrade to paid GPU tier for faster processing
```

### Database Connection Pool Exhausted

**Symptom**: "connection pool exhausted" errors

**Solutions**:
```bash
# Increase pool size in Render env vars
DB_POOL_MAX=30
DB_POOL_MIN=10

# Or upgrade Neon plan for more connections
```

### Images Not Loading

**Symptom**: Evidence images show broken image icon

**Solutions**:
```bash
# Verify Cloudinary credentials are correct
# Check browser console for CORS errors on Cloudinary URLs
# Ensure CLOUDINARY_CLOUD_NAME matches actual cloud name (not display name)

# Test direct Cloudinary access
curl https://res.cloudinary.com/YOUR_CLOUD_NAME/image/upload/v1/test.jpg
```

### Frontend Shows Localhost URLs

**Symptom**: API calls go to `localhost:5001` instead of Render

**Solutions**:
```bash
# Rebuild frontend with correct env var
# In Vercel settings, verify:
VITE_API_URL=https://your-backend.onrender.com/api/v1

# Redeploy from Vercel dashboard
# Clear browser cache (Cmd+Shift+R)
```

---

## 🔐 **Security Best Practices**

### JWT Secrets

```bash
# NEVER use default or simple secrets
❌ JWT_SECRET=secret123
✅ JWT_SECRET=$(node -e "console.log(require('crypto').randomBytes(64).toString('hex'))")
```

### API Keys

```bash
# Use different keys for each environment
# Local
AI_SERVICE_API_KEY=local-dev-key-12345

# Production
AI_SERVICE_API_KEY=prod-secure-key-67890-xyz
```

### Database

```bash
# Always use SSL for Neon
DATABASE_URL=postgresql://...?sslmode=require

# Never expose DATABASE_URL in frontend code
```

### Environment Variables

```bash
# NEVER commit .env files
echo ".env" >> .gitignore

# Use .env.example as template
cp backend/.env.example backend/.env
# Then fill in actual values
```

---

## 📊 **Monitoring & Logs**

### Render Logs

```bash
# View live logs
https://dashboard.render.com/web/YOUR_SERVICE/logs
```

### HuggingFace Logs

```bash
# View Space logs
https://huggingface.co/spaces/USERNAME/SPACE_NAME/logs
```

### Vercel Logs

```bash
# View function logs
https://vercel.com/YOUR_TEAM/YOUR_PROJECT/deployments
```

### Neon Analytics

```bash
# Monitor database performance
https://console.neon.tech/app/projects/YOUR_PROJECT/monitoring
```

---

## 🚀 **Continuous Deployment**

### Automatic Deployments

Once configured, deployments happen automatically:

```bash
# Make changes
git add .
git commit -m "Update feature"
git push origin main

# Vercel auto-deploys frontend
# Render auto-deploys backend
# HuggingFace auto-deploys AI service
```

### Rollback (if needed)

```bash
# Vercel: Go to Deployments → Previous deployment → "Promote to Production"
# Render: Go to Events → Select previous deploy → "Redeploy"
# HuggingFace: Go to Commits → Select previous commit → "Build"
```

---

## 📞 **Support**

### Useful Links

- **Backend Logs**: [Render Dashboard](https://dashboard.render.com)
- **Frontend Analytics**: [Vercel Analytics](https://vercel.com/analytics)
- **Database Console**: [Neon Console](https://console.neon.tech)
- **AI Service**: [HuggingFace Spaces](https://huggingface.co/spaces)
- **Storage**: [Cloudinary Console](https://cloudinary.com/console)

### Common Commands Reference

```bash
# Test backend locally
cd backend && npm run dev

# Test frontend locally
cd frontend && npm run dev

# Test AI service locally
cd ai-service && python -m uvicorn main:app --reload

# Build frontend for production
cd frontend && npm run build

# Run database migrations
cd backend && npm run migrate

# Seed demo data
cd backend && npm run seed
```

---

## 🎉 **Production Checklist**

Before going live, verify:

- [ ] All .env.example files are documented
- [ ] No hardcoded secrets in code
- [ ] CORS configured with exact URLs
- [ ] Database migrations run successfully
- [ ] SSL enabled for database connections
- [ ] JWT secrets are strong (64+ chars)
- [ ] Cloudinary credentials tested
- [ ] Health check endpoints return 200 OK
- [ ] Frontend calls correct API URL (not localhost)
- [ ] AI service accessible from backend
- [ ] File uploads work end-to-end
- [ ] Error logging configured
- [ ] Rate limiting enabled
- [ ] Admin account created (via seed script)
- [ ] Password reset flow tested
- [ ] Payment gateway in test mode (if applicable)

---

## 📝 **Quick Reference: URLs After Deployment**

```bash
# Frontend (Vercel)
https://your-app.vercel.app

# Backend (Render)
https://your-backend.onrender.com

# API Endpoint
https://your-backend.onrender.com/api/v1

# AI Service (HuggingFace)
https://your-username-aitraffic.hf.space

# Database (Neon - internal)
postgresql://user:pass@host.neon.tech/db?sslmode=require

# Cloudinary (asset URLs)
https://res.cloudinary.com/your-cloud-name/
```

---

## 🔄 **Environment Variable Summary**

### Backend (Render)

```bash
NODE_ENV=production
DATABASE_URL=postgresql://...
JWT_ACCESS_SECRET=<64-char-secret>
JWT_REFRESH_SECRET=<64-char-secret>
AI_SERVICE_URL=https://your-username-aitraffic.hf.space
AI_SERVICE_API_KEY=<your-key>
FRONTEND_URL=https://your-app.vercel.app
CLOUDINARY_CLOUD_NAME=<name>
CLOUDINARY_API_KEY=<key>
CLOUDINARY_API_SECRET=<secret>
SMTP_EMAIL=<email>
SMTP_APP_PASSWORD=<password>
```

### Frontend (Vercel)

```bash
VITE_API_URL=https://your-backend.onrender.com/api/v1
VITE_APP_NAME=AI TrafficCam
VITE_ENABLE_AI_ANALYSIS=true
```

### AI Service (HuggingFace)

```bash
BACKEND_URL=https://your-backend.onrender.com/api/v1
API_KEY=<your-key>
ENV=production
PORT=7860
ALLOWED_ORIGINS=https://your-app.vercel.app
```

---

**🎯 Deployment Complete!** Your AI TrafficCam system is now live in production.

**📧 Need Help?** Check the [Troubleshooting](#troubleshooting) section or review platform-specific documentation.

---

**Last Updated**: February 2026  
**Version**: 1.0.0  
**License**: MIT
