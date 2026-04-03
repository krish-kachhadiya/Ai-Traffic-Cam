# 🎯 Quick Reference: Database Reset

## ✅ What's Fixed

1. **Import Path Error** - Fixed incorrect path in reset script
2. **Test Data Updated** - Now matches old demo data structure:
   - 10 Citizens (previously 2)
   - 2 Police Officers
   - 2 Admins (previously 1)
   - 20 Vehicles total (10 cars + 10 bikes, previously 4)

---

## 🚀 How to Reset Database

```bash
cd backend
npm run reset-db
```

When prompted, type: **DELETE EVERYTHING** (exact match, case-sensitive)

---

## 📝 Login Credentials (Password: Demo@123 for ALL)

### Citizens (10):
- rajesh.kumar@demo.com
- priya.sharma@demo.com
- amit.patel@demo.com
- sneha.desai@demo.com
- vikram.singh@demo.com
- anjali.mehta@demo.com
- rohit.joshi@demo.com
- kavita.shah@demo.com
- suresh.reddy@demo.com
- deepa.nair@demo.com

### Police (2):
- arjun.rao@police.gov.in (Badge: POL001)
- meera.iyer@police.gov.in (Badge: POL002)

### Admins (2):
- suresh@admin.gov.in
- lakshmi@admin.gov.in

---

## 🚗 Vehicles (20 Total)

**Each citizen owns 1 car + 1 bike:**

| Citizen      | Car        | Bike       |
|--------------|------------|------------|
| Rajesh Kumar | GJ01AB1001 | GJ01BK2001 |
| Priya Sharma | GJ01AB1002 | GJ01BK2002 |
| Amit Patel   | GJ01AB1003 | GJ01BK2003 |
| ... (7 more) | ...        | ...        |

---

## 🔥 What Gets Deleted

**EVERYTHING:**
- All users
- All vehicles
- All traffic videos
- All violations
- All disputes
- All payments
- All audit logs
- All tables dropped completely

---

## ✅ What Gets Created

**Fresh Test Data:**
- 14 Users total
- 20 Vehicles total
- 8 Violation Rules (red light, speed, helmet, etc.)
- 5 System Configurations

---

## 📖 Full Documentation

See [DATABASE_RESET_GUIDE.md](DATABASE_RESET_GUIDE.md) for complete details.

---

**Status:** ✅ Ready to use  
**Last Updated:** 24 Feb 2026  
**Password for ALL accounts:** Demo@123
