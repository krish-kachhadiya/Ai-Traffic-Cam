# 🔐 Production Environment Variables - Copy & Paste Guide

## 📋 **Copy These Exact Values to Your Deployment Platforms**

---

## 🟢 **BACKEND (Render)**

Go to: Render Dashboard → Your Backend Service → Environment

```bash
NODE_ENV=production
# ⚠️ Render auto-sets PORT, but you can leave as 5000 for reference
PORT=5000

# DATABASE_URL already includes sslmode=verify-full, so no separate DB_SSL needed
DATABASE_URL=postgresql://neondb_owner:npg_1yPr8dLsOcIW@ep-old-silence-a1z1rqid-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=verify-full

# Generate new secrets for production (more secure):
# node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
JWT_ACCESS_SECRET=8f3d2a1c5e7b9d6f4a2c8e1b3d5f7a9c2e4b6d8f1a3c5e7b9d2f4a6c8e1b3d5f7a9c2e4b6d8f1a3c5e7b9d2f4a6c8e1b
JWT_REFRESH_SECRET=3a5c7e9b1d3f5a7c9e1b3d5f7a9c1e3b5d7f9a1c3e5b7d9f1a3c5e7b9d1f3a5c7e9b1d3f5a7c9e1b3d5f7a9c1e3b5d

# ⚠️ Update this after deploying AI service to HuggingFace
AI_SERVICE_URL=https://your-username-aitraffic.hf.space

# Generate 96-char API key for production:
# node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
AI_SERVICE_API_KEY=aa7f4630e9776acc3b48f1060354478dcdaa3f910e4d54a0f1019e2b6270f854cf0052b289c28ea106284535afdc99c7

# ⚠️ Update this after deploying frontend to Vercel
FRONTEND_URL=https://your-app.vercel.app,http://localhost:3000

# UNIFIED CLOUDINARY FORMAT (Recommended):
# Format: cloudinary://api_key:api_secret@cloud_name
CLOUDINARY_URL=cloudinary://897427516999758:Pa8yhQ8VkqSc71ja7sPUHyqyVIo@duv1c-simd

# Legacy format (if you prefer - but unified format is recommended):
# CLOUDINARY_CLOUD_NAME=duv1c-simd
# CLOUDINARY_API_KEY=897427516999758
# CLOUDINARY_API_SECRET=Pa8yhQ8VkqSc71ja7sPUHyqyVIo

LOG_LEVEL=info
MAX_FILE_SIZE=500000000
UPLOAD_PATH=./uploads
```

---

## 🔵 **FRONTEND (Vercel)**

Go to: Vercel Dashboard → Your Project → Settings → Environment Variables

```bash
# ⚠️ Update this after deploying backend to Render
VITE_API_URL=https://your-backend.onrender.com/api/v1

VITE_APP_NAME=AI TrafficCam
VITE_APP_VERSION=1.0.0
VITE_ENABLE_AI_ANALYSIS=true
VITE_ENABLE_DISPUTE_AI=true
VITE_ENABLE_PAYMENT=true
VITE_DEMO_MODE=false
```

---

## 🟣 **AI SERVICE (HuggingFace Spaces)**

Go to: HuggingFace → Your Space → Settings → Variables and secrets

```bash
NODE_ENV=production
DEBUG=false
PORT=7860
# ⚠️ HuggingFace uses port 7860 by default

# ⚠️ Update this after deploying backend to Render
BACKEND_URL=https://your-backend.onrender.com/api/v1

# API Key MUST match AI_SERVICE_API_KEY in backend (same 96-char key):
API_KEY=aa7f4630e9776acc3b48f1060354478dcdaa3f910e4d54a0f1019e2b6270f854cf0052b289c28ea106284535afdc99c7

# DATABASE_URL already includes sslmode=verify-full
DATABASE_URL=postgresql://neondb_owner:npg_1yPr8dLsOcIW@ep-old-silence-a1z1rqid-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=verify-full

# UNIFIED CLOUDINARY FORMAT (Recommended):
CLOUDINARY_URL=cloudinary://897427516999758:Pa8yhQ8VkqSc71ja7sPUHyqyVIo@duv1c-simd

# Legacy format (if needed for backward compatibility):
# CLOUDINARY_CLOUD_NAME=duv1c-simd
# CLOUDINARY_API_KEY=897427516999758
# CLOUDINARY_API_SECRET=Pa8yhQ8VkqSc71ja7sPUHyqyVIo

PROCESSING_TIMEOUT=600
FRAME_SAMPLE_RATE=30
CONFIDENCE_THRESHOLD=0.5

# ⚠️ Update this after deploying frontend to Vercel
ALLOWED_ORIGINS=https://your-app.vercel.app,http://localhost:3000

# HuggingFace specific
HF_HOME=/tmp/huggingface
```

---

## 📝 **Deployment Order & URL Updates**

### **Step 1: Deploy Backend to Render**
1. Add all backend env vars above
2. Deploy
3. Copy your backend URL: `https://your-backend.onrender.com`

### **Step 2: Deploy AI Service to HuggingFace**
1. Add all AI service env vars above
2. Update `BACKEND_URL` with your Render URL from Step 1
3. Deploy
4. Copy your HF Space URL: `https://your-username-aitraffic.hf.space`

### **Step 3: Update Backend with AI Service URL**
1. Go back to Render → Backend → Environment
2. Update `AI_SERVICE_URL` with your HF URL from Step 2
3. Save (auto-redeploys)

### **Step 4: Deploy Frontend to Vercel**
1. Add all frontend env vars above
2. Update `VITE_API_URL` with your Render URL from Step 1
3. Deploy
4. Copy your Vercel URL: `https://your-app.vercel.app`

### **Step 5: Final CORS Updates**
1. **Render Backend** → Update `FRONTEND_URL`:
   ```
   FRONTEND_URL=https://your-app.vercel.app,http://localhost:3000
   ```

2. **HuggingFace AI Service** → Update `ALLOWED_ORIGINS`:
   ```
   ALLOWED_ORIGINS=https://your-app.vercel.app,http://localhost:3000
   ```

---

## ✅ **Verification Commands**

```bash
# Test Backend Health
curl https://your-backend.onrender.com/api/v1/health

# Test AI Service Health
curl https://your-username-aitraffic.hf.space/health

# Test Frontend (open in browser)
https://your-app.vercel.app
```

---

## 🔒 **Security Notes**

### **Your Current Credentials:**
- **Database**: Same Neon URL for local and production ✅
- **Cloudinary**: Same credentials everywhere ✅
- **JWT Secrets**: Same for now (consider generating new ones for production)

### **What's Safe to Commit:**
- ❌ `.env` files (already gitignored)
- ✅ `.env.example` files (templates only)
- ✅ All code files
- ✅ Configuration files

### **Generate New Production JWT Secrets (Recommended):**
```bash
# Run on your local machine
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
# Copy output

node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
# Copy output

# Use these new values in Render's JWT_ACCESS_SECRET and JWT_REFRESH_SECRET
```

---

## 🎯 **Quick Reference**

| Variable | Local | Production | Where to Update |
|----------|-------|------------|-----------------|
| `DATABASE_URL` | Same | Same | Neon (no change needed) |
| `CLOUDINARY_URL` | Same | Same | Cloudinary (unified format) |
| `AI_SERVICE_URL` | localhost:8000 | HF Space URL | Render Backend |
| `BACKEND_URL` | localhost:5001 | Render URL | HF Space |
| `VITE_API_URL` | localhost:5001 | Render URL | Vercel |
| `FRONTEND_URL` | localhost:3000 | Vercel URL | Render Backend |
| `ALLOWED_ORIGINS` | localhost | Vercel URL | HF Space |
| `AI_SERVICE_API_KEY` | 96-char key | Same 96-char key | Backend & AI Service (must match) |

**Key Changes from Old Setup:**
- ✅ `CLOUDINARY_URL` replaces separate `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
- ✅ `NODE_ENV` used consistently (not `ENV`)
- ✅ `DB_SSL` removed (SSL auto-detected from `DATABASE_URL` sslmode)
- ✅ `BACKEND_API_KEY` removed (unused variable)
- ✅ `AI_SERVICE_API_KEY` must be 96 characters minimum
- ✅ `DATABASE_URL` uses `sslmode=verify-full` (not `sslmode=require`)

---

## 💾 **Backup Your .env Files**

Your local `.env` files are now configured with working credentials. Back them up securely:

```bash
# Create a secure backup
mkdir -p ~/ai-trafficcam-secrets-backup
cp backend/.env ~/ai-trafficcam-secrets-backup/backend.env
cp frontend/.env ~/ai-trafficcam-secrets-backup/frontend.env
cp ai-service/.env ~/ai-trafficcam-secrets-backup/ai-service.env

# Make backup secure (macOS)
chmod 600 ~/ai-trafficcam-secrets-backup/*.env
```

---

**📌 Keep this file handy during deployment!**

**🚀 Next Step**: Follow [QUICK_DEPLOY_CHECKLIST.md](QUICK_DEPLOY_CHECKLIST.md) to deploy!
