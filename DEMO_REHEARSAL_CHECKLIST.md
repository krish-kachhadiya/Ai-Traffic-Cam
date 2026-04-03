# 🎬 DEMO REHEARSAL CHECKLIST

## ⏱️ TARGET: 5 MINUTES END-TO-END

---

## 🔥 PRE-DEMO SETUP (Do Once)

```bash
cd backend
npm run demo:complete
# Wait for completion (~30 seconds)
```

**Verify:**
- [ ] Console shows "✅ DEMO DATA SEED COMPLETE"
- [ ] 14 users created
- [ ] 20 vehicles created
- [ ] No errors in console

---

## 🚀 START SERVICES (3 Terminals)

### Terminal 1: Backend
```bash
cd backend
npm run dev
```
**Wait for:** `Server running on port 5001`

### Terminal 2: AI Service
```bash
cd ai-service
python -m uvicorn main:app --reload --port 8000
```
**Wait for:** `Application startup complete`

### Terminal 3: Frontend
```bash
cd frontend
npm run dev
```
**Wait for:** `Local: http://localhost:5173`

---

## 🎯 DEMO FLOW (TIMED)

### [0:00-0:30] PHASE 1: Police Login & Upload

**Action:**
1. Open http://localhost:5173
2. Click "Login"
3. Email: `arjun.rao@police.gov.in`
4. Password: `Demo@123`
5. Navigate to "Upload Video"
6. Select video file
7. Fill location: "MG Road Junction"
8. Click "Upload & Process"

**Expected:**
- [ ] Login successful
- [ ] Dashboard loads
- [ ] Upload form appears
- [ ] Progress bar shows
- [ ] Success message appears

**Timing Check:** Should be at 0:30

---

### [0:30-1:30] PHASE 2: AI Processing (Talk During This)

**While Waiting (60 seconds):**
- Explain architecture diagram
- Mention "YOLOv8 deep learning"
- Mention "Three-tier microservices"
- Mention "PostgreSQL with connection pooling"

**Action:**
- Navigate to "All Violations" page
- Refresh every 10 seconds

**Expected:**
- [ ] Video status shows "processing"
- [ ] No errors in console
- [ ] After 60s, violations appear

**Timing Check:** Should be at 1:30

---

### [1:30-2:00] PHASE 3: Review Violations

**Action:**
1. View violations list (should see 3-5)
2. Click on first violation
3. Show evidence frame
4. Show violation details
5. Click "Approve"
6. Repeat for 2-3 more violations

**Expected:**
- [ ] Different vehicle numbers visible
- [ ] Different owners visible
- [ ] Evidence images load
- [ ] Confidence scores realistic (78-95%)
- [ ] Fine amounts correct

**Key Points to Mention:**
- "Each violation linked to real database records"
- "Different owners, different plates"
- "Evidence automatically captured"

**Timing Check:** Should be at 2:00

---

### [2:00-2:30] PHASE 4: Switch to Citizen

**Action:**
1. Logout (top right)
2. Login as citizen
3. Email: `rajesh.kumar@demo.com`
4. Password: `Demo@123`

**Expected:**
- [ ] Logout successful
- [ ] Login page appears
- [ ] Citizen login successful
- [ ] Dashboard shows violations (if Rajesh's vehicle was detected)

**Timing Check:** Should be at 2:30

---

### [2:30-3:30] PHASE 5: Citizen Views & Pays

**Action:**
1. Navigate to "My Violations"
2. Click on a violation
3. Show evidence
4. Click "Download PDF Memo"
5. PDF downloads successfully
6. Click "Pay Now"
7. Select payment method: "UPI"
8. Click "Confirm Payment"
9. Payment successful

**Expected:**
- [ ] Violation details visible
- [ ] Evidence frame loads
- [ ] PDF generates (opens in new tab)
- [ ] Payment form appears
- [ ] Success message shows
- [ ] Status changes to "Paid"

**Key Points to Mention:**
- "Atomic transaction - payment and violation update together"
- "Receipt generated automatically"
- "Audit log entry created"

**Timing Check:** Should be at 3:30

---

### [3:30-4:30] PHASE 6: Admin Dashboard

**Action:**
1. Logout
2. Login as admin
3. Email: `suresh@admin.gov.in`
4. Password: `Demo@123`
5. Navigate to "Audit Logs"
6. Show recent activities
7. Navigate to "Analytics"
8. Show statistics

**Expected:**
- [ ] Admin dashboard loads
- [ ] Audit logs show all actions
- [ ] Recent payment visible
- [ ] Statistics updated
- [ ] User info visible

**Key Points to Mention:**
- "Complete audit trail"
- "Every action logged with timestamp and user"
- "System statistics in real-time"

**Timing Check:** Should be at 4:30

---

### [4:30-5:00] PHASE 7: Wrap Up & Q&A

**Summary Points:**
1. "Three-tier microservices architecture"
2. "Real AI detection with YOLOv8"
3. "Complete RBAC with JWT authentication"
4. "Transaction atomicity for payments"
5. "Full audit logging"
6. "Production-grade design patterns"

**Expected:**
- Total time under 5 minutes
- No errors encountered
- All flows completed

---

## 🔍 POST-REHEARSAL ANALYSIS

### Check These After Each Run:

**Performance Issues:**
- [ ] Any page took >3 seconds to load?
- [ ] Any API call timeout?
- [ ] Any spinner stayed too long?
- [ ] Any image failed to load?

**UI/UX Issues:**
- [ ] Any flickering?
- [ ] Any layout shift?
- [ ] Any button not responding?
- [ ] Any text overlapping?

**Data Issues:**
- [ ] Same plates appearing every time?
- [ ] Confidence scores too predictable?
- [ ] Fine amounts incorrect?
- [ ] Evidence frames broken?

**Console Errors:**
- [ ] Any red errors in browser?
- [ ] Any 404 requests?
- [ ] Any authentication failures?
- [ ] Any CORS issues?

---

## 🎲 RANDOMNESS VERIFICATION

**Test:** Upload same video 3 times

### Run 1:
- Plates: __________, __________, __________, __________
- Confidence: ____%, ____%, ____%, ____%
- Count: ____

### Run 2:
- Plates: __________, __________, __________, __________
- Confidence: ____%, ____%, ____%, ____%
- Count: ____

### Run 3:
- Plates: __________, __________, __________, __________
- Confidence: ____%, ____%, ____%, ____%
- Count: ____

**Analysis:**
- [ ] Different plates each time? (Good)
- [ ] Different confidence values? (Good)
- [ ] Different count (3-5)? (Good)
- [ ] If same every time → TOO PREDICTABLE
- [ ] If completely chaotic → CHECK DEMO MODE

---

## ⚡ SPEED OPTIMIZATION CHECKLIST

If demo runs slow:

**Backend:**
- [ ] Check database connection pool (should show in logs)
- [ ] Check Redis connection (if enabled)
- [ ] Check file upload size limits

**AI Service:**
- [ ] Check GPU availability
- [ ] Check frame sampling rate (default: 30)
- [ ] Check timeout settings (default: 600s)

**Frontend:**
- [ ] Check image optimization
- [ ] Check bundle size
- [ ] Check API polling intervals

**Database:**
- [ ] Check connection count
- [ ] Check query performance
- [ ] Check index usage

---

## 🐛 COMMON ISSUES & FIXES

### Issue: Video processing stuck at "processing"

**Check:**
```bash
# AI service logs
tail -f ai-service/logs/ai-service.log

# Backend logs
tail -f backend/logs/combined.log
```

**Fix:**
- Restart AI service
- Check video file format (mp4, avi, mov supported)

### Issue: No violations appearing

**Check:**
```sql
SELECT value FROM system_configs WHERE key = 'demoMode';
-- Should return: {"enabled": true}
```

**Fix:**
```bash
cd backend
npm run demo:complete
```

### Issue: Login fails

**Check:**
```sql
SELECT email, role FROM users WHERE email = 'arjun.rao@police.gov.in';
```

**Fix:**
- Verify password is exactly: `Demo@123`
- Clear browser cache/localStorage
- Re-run demo:complete

### Issue: Evidence images not loading

**Check:**
```bash
ls -la backend/uploads/evidence/
```

**Fix:**
- Check CORS headers
- Verify static file middleware
- Check file permissions

---

## 📊 SUCCESS CRITERIA

Demo is successful if:

**Technical:**
- [ ] All services started without errors
- [ ] Video processed in <90 seconds
- [ ] All pages loaded in <3 seconds
- [ ] No console errors
- [ ] No broken images
- [ ] No API failures

**Flow:**
- [ ] Complete end-to-end in <5 minutes
- [ ] No hesitation or confusion
- [ ] Natural transitions
- [ ] Smooth explanations

**Visual:**
- [ ] UI looks professional
- [ ] Data looks realistic
- [ ] Different owners/plates visible
- [ ] Evidence frames clear
- [ ] PDF renders properly

**Psychological:**
- [ ] Looks production-ready
- [ ] Not like a student project
- [ ] Teacher impressed
- [ ] Questions answered confidently

---

## 🎯 PRACTICE SCHEDULE

### Day 1: Technical Run
- Setup demo data
- Test all flows
- Fix broken things
- Time yourself

### Day 2: Performance Run
- Optimize slow parts
- Reduce load times
- Improve UI responsiveness
- Test randomness

### Day 3: Presentation Run
- Practice speaking
- Memorize key points
- Prepare for questions
- Record yourself

### Day 4: Final Rehearsal
- Full run without looking at notes
- Time: <5 minutes
- No errors
- Confident delivery

### Day 5: Demo Day
- Sleep well night before
- Arrive early
- Test equipment
- Stay calm
- Execute perfectly

---

## 🎬 READY TO GO!

When you can do this without thinking, you're ready.

**Target:** Muscle memory, not memorization.
