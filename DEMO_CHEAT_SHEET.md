# ⚡ DEMO SYSTEM - COMMAND CHEAT SHEET

## 🚀 SETUP (First Time)

```bash
cd backend && npm run demo:complete
```
**Time:** ~30 seconds  
**Result:** Fresh system with all demo data

---

## 🔄 START SERVICES

```bash
# Terminal 1
cd backend && npm run dev

# Terminal 2  
cd ai-service && python -m uvicorn main:app --reload --port 8000

# Terminal 3
cd frontend && npm run dev
```

---

## 🔑 QUICK LOGIN

| Role | Email | Password |
|------|-------|----------|
| **Police** | arjun.rao@police.gov.in | Demo@123 |
| **Citizen** | rajesh.kumar@demo.com | Demo@123 |
| **Admin** | suresh@admin.gov.in | Demo@123 |

---

## 🎬 DEMO STEPS

1. Login as police (**arjun.rao@police.gov.in**)
2. Upload video
3. Wait 30-60 seconds
4. View 3-5 violations (different owners)
5. Approve violations
6. Login as citizen (**rajesh.kumar@demo.com**)
7. View challan & download PDF
8. Pay fine
9. View receipt

---

## 🐛 QUICK FIX

**If anything breaks:**
```bash
cd backend && npm run demo:complete && npm run dev
```

---

## ✅ HEALTH CHECKS

```bash
# Backend
curl http://localhost:5001/api/v1/health

# AI Service
curl http://localhost:8000/health

# Frontend
open http://localhost:5173
```

---

## 📊 VERIFY DATA

```sql
-- Check users (should be 14)
SELECT COUNT(*) FROM users;

-- Check vehicles (should be 20)
SELECT COUNT(*) FROM vehicles;

-- Check demo mode (should be true)
SELECT value FROM system_configs WHERE key = 'demoMode';
```

---

## 🚗 PLATES TO REMEMBER

- **Cars:** GJ01AB1001 to GJ01AB1010
- **Bikes:** GJ01BK2001 to GJ01BK2010

---

## 💰 FINES TO MENTION

- Speed: ₹2,000
- No Helmet: ₹1,000
- Red Light: ₹1,500

---

## 🎯 KEY TALKING POINTS

1. "Three-tier microservices architecture"
2. "Real YOLOv8 AI detection"
3. "Smart demo mode for consistent results"
4. "Complete database integrity"
5. "Production-grade security"
6. "Full audit trail"
7. "Queue-based scalable processing"

---

## 📁 IMPORTANT FILES

- `backend/src/scripts/setupCompleteDemo.js` - Setup script
- `backend/src/services/demoPlateService.js` - Smart logic
- `backend/src/queues/videoQueue.js` - Video processing
- `DEMO_SETUP_COMPLETE_GUIDE.md` - Full docs

---

## 🔥 EMERGENCY COMMANDS

```bash
# Reset everything
npm run demo:reset

# Seed data only
npm run demo:seed

# Complete setup
npm run demo:complete
```

---

## 📞 DURING DEMO TROUBLESHOOTING

**Video not processing?**
- Check AI service is running (port 8000)
- Check backend logs: `tail -f backend/logs/combined.log`

**No violations appearing?**
- Wait 60 seconds (AI processing time)
- Check demo mode: `grep DEMO_MODE backend/.env`

**Can't login?**
- Email: arjun.rao@police.gov.in
- Password: Demo@123 (exact case)

---

## ✅ PREFLIGHT CHECKLIST

Before demo starts:
- [ ] Run `npm run demo:complete`
- [ ] Start all 3 services
- [ ] Test police login
- [ ] Test video upload
- [ ] Verify violations appear
- [ ] Have test videos ready

---

## 🎓 DEMO SCRIPT (2 MIN)

**0:00-0:15** - Upload video as police  
**0:15-0:45** - Wait, explain architecture  
**0:45-1:00** - Show violations (3-5 different owners)  
**1:00-1:15** - Approve violations  
**1:15-1:30** - Switch to citizen view  
**1:30-1:45** - Show PDF download  
**1:45-2:00** - Complete payment  

---

**Keep this handy during demo! 📌**
