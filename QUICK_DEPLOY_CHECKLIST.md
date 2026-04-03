# 🚀 Quick Deployment Checklist

## Step-by-Step Deployment Order

### 1️⃣ **Database (Neon)** - 5 minutes
- [ ] Create Neon account
- [ ] Create new project: `ai-trafficcam-prod`
- [ ] Copy `DATABASE_URL` (with `?sslmode=require`)
- [ ] Run migrations locally: `cd backend && npm run migrate`

### 2️⃣ **Storage (Cloudinary)** - 5 minutes
- [ ] Create Cloudinary account
- [ ] Copy credentials from dashboard:
  ```
  CLOUDINARY_CLOUD_NAME=
  CLOUDINARY_API_KEY=
  CLOUDINARY_API_SECRET=
  ```

### 3️⃣ **Backend (Render)** - 10 minutes
- [ ] Push code to GitHub
- [ ] Create Render Web Service
- [ ] Configure:
  ```
  Root Directory: backend
  Build: npm install
  Start: npm start
  ```
- [ ] Add ALL environment variables from `backend/.env.example`
- [ ] Generate JWT secrets:
  ```bash
  node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
  ```
- [ ] Deploy and copy URL: `https://your-backend.onrender.com`
- [ ] Test: `curl https://your-backend.onrender.com/api/v1/health`

### 4️⃣ **AI Service (HuggingFace)** - 15 minutes
- [ ] Create HuggingFace Space: `ai-trafficcam-detector`
- [ ] Choose: Docker SDK, CPU Basic
- [ ] Add environment variables from `ai-service/.env.example`
- [ ] Set `BACKEND_URL=https://your-backend.onrender.com/api/v1`
- [ ] Push to HuggingFace:
  ```bash
  cd ai-service
  git remote add hf https://huggingface.co/spaces/USERNAME/SPACE_NAME
  git push hf main
  ```
- [ ] Copy URL: `https://your-username-aitraffic.hf.space`
- [ ] Test: `curl https://your-username-aitraffic.hf.space/health`

### 5️⃣ **Update Backend with AI Service URL** - 2 minutes
- [ ] Go to Render → Backend → Environment
- [ ] Update: `AI_SERVICE_URL=https://your-username-aitraffic.hf.space`
- [ ] Save (auto-redeploys)

### 6️⃣ **Frontend (Vercel)** - 10 minutes
- [ ] Go to Vercel → New Project
- [ ] Import GitHub repository
- [ ] Configure:
  ```
  Root Directory: frontend
  Framework: Vite
  Build: npm run build
  Output: dist
  ```
- [ ] Add environment variable:
  ```
  VITE_API_URL=https://your-backend.onrender.com/api/v1
  ```
- [ ] Deploy and copy URL: `https://your-app.vercel.app`

### 7️⃣ **Final: Update CORS** - 5 minutes
- [ ] Render Backend → Environment:
  ```
  FRONTEND_URL=https://your-app.vercel.app,http://localhost:3000
  ```
- [ ] HuggingFace AI Service → Settings → Variables:
  ```
  ALLOWED_ORIGINS=https://your-app.vercel.app,http://localhost:3000
  ```
- [ ] Wait for auto-redeploy (~2 min)

### 8️⃣ **Verification** - 10 minutes
- [ ] Test health endpoints:
  ```bash
  curl https://your-backend.onrender.com/api/v1/health
  curl https://your-username-aitraffic.hf.space/health
  ```
- [ ] Open frontend: `https://your-app.vercel.app`
- [ ] Register new user
- [ ] Login and verify dashboard loads
- [ ] Upload test video (as Police user)
- [ ] Check Cloudinary for uploaded evidence
- [ ] Verify violations appear in dashboard

---

## 📋 **Environment Variables Quick Copy**

### Render (Backend)
```bash
NODE_ENV=production
DATABASE_URL=postgresql://user:pass@host.neon.tech/db?sslmode=require
DB_SSL=true
JWT_ACCESS_SECRET=<generate-64-char-string>
JWT_REFRESH_SECRET=<generate-64-char-string>
AI_SERVICE_URL=https://your-username-aitraffic.hf.space
AI_SERVICE_API_KEY=<your-secure-key>
FRONTEND_URL=https://your-app.vercel.app,http://localhost:3000
CLOUDINARY_CLOUD_NAME=<your-cloudinary-name>
CLOUDINARY_API_KEY=<your-cloudinary-key>
CLOUDINARY_API_SECRET=<your-cloudinary-secret>
SMTP_EMAIL=your-email@gmail.com
SMTP_APP_PASSWORD=<16-char-gmail-app-password>
EMAIL_FROM=AI TrafficCam <noreply@yourdomain.com>
LOG_LEVEL=info
```

### Vercel (Frontend)
```bash
VITE_API_URL=https://your-backend.onrender.com/api/v1
VITE_APP_NAME=AI TrafficCam
VITE_ENABLE_AI_ANALYSIS=true
VITE_ENABLE_DISPUTE_AI=true
VITE_ENABLE_PAYMENT=true
```

### HuggingFace (AI Service)
```bash
BACKEND_URL=https://your-backend.onrender.com/api/v1
BACKEND_API_KEY=<your-backend-internal-key>
API_KEY=<your-ai-service-key>
ENV=production
PORT=7860
DEBUG=false
ALLOWED_ORIGINS=https://your-app.vercel.app,http://localhost:3000
CLOUDINARY_CLOUD_NAME=<your-cloudinary-name>
CLOUDINARY_API_KEY=<your-cloudinary-key>
CLOUDINARY_API_SECRET=<your-cloudinary-secret>
PROCESSING_TIMEOUT=600
```

---

## 🔧 **Generate Secrets**

```bash
# JWT Access Secret (64 chars)
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"

# JWT Refresh Secret (64 chars)
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"

# AI Service API Key (32 chars)
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# Backend Internal Key (32 chars)
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

---

## ⚡ **Common Issues & Quick Fixes**

### Issue: CORS Error
```bash
# Fix: Update FRONTEND_URL in Render
FRONTEND_URL=https://your-exact-vercel-domain.vercel.app

# No trailing slash!
# Must match exactly
```

### Issue: Database Connection Failed
```bash
# Fix: Ensure DATABASE_URL has SSL mode
DATABASE_URL=postgresql://...?sslmode=require

# Also set:
DB_SSL=true
```

### Issue: Frontend Calls Localhost
```bash
# Fix: Rebuild Vercel with correct env var
VITE_API_URL=https://your-backend.onrender.com/api/v1

# Then redeploy from Vercel dashboard
```

### Issue: AI Service Timeout
```bash
# Fix: Increase timeout in Render
AI_SERVICE_TIMEOUT=600000

# Or upgrade HuggingFace Space to GPU tier
```

---

## 📊 **Final URLs (Example)**

```bash
Frontend:  https://ai-trafficcam.vercel.app
Backend:   https://ai-trafficcam-api.onrender.com
AI:        https://username-aitraffic.hf.space
Database:  ep-xxx-xxx.neon.tech (internal)
Storage:   res.cloudinary.com/your-cloud-name
```

---

## ✅ **Success Indicators**

- ✅ All health endpoints return 200 OK
- ✅ Frontend loads without console errors
- ✅ Login/Register works
- ✅ Dashboard displays data
- ✅ Video upload succeeds
- ✅ Evidence images visible
- ✅ No localhost URLs in production
- ✅ CORS errors resolved

---

## 🎯 **Total Time: ~1 hour**

- Database setup: 5 min
- Cloudinary: 5 min
- Backend deploy: 10 min
- AI service deploy: 15 min
- Frontend deploy: 10 min
- CORS updates: 5 min
- Testing: 10 min

---

**🚀 Ready to Deploy?** Follow the steps in order!

**Need Details?** See [PRODUCTION_DEPLOYMENT_GUIDE.md](./PRODUCTION_DEPLOYMENT_GUIDE.md)
