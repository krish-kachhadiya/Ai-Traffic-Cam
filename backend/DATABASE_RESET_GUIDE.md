# 🔥 Database Complete Reset Guide

## What This Does

The database reset script will **PERMANENTLY DELETE ALL DATA** and reload with fresh test data only.

### Deleted Items:
- ✅ All Users (citizens, police, admins)
- ✅ All Vehicles
- ✅ All Traffic Videos
- ✅ All Violations
- ✅ All Disputes
- ✅ All Payments
- ✅ All Audit Logs
- ✅ All System Configurations
- ✅ **EVERY SINGLE TABLE**

### What You Get After Reset:
- ✅ 10 Citizens (with 1 car + 1 bike each)
- ✅ 2 Police Officers
- ✅ 2 Admins
- ✅ 20 Vehicles Total (10 cars, 10 motorcycles)
- ✅ 8 Violation Rules (speed, helmet, red light, etc.)
- ✅ System Configuration
- ✅ **NOTHING ELSE** (completely clean)

---

## How To Run

### Step 1: Navigate to backend
```bash
cd backend
```

### Step 2: Run reset command
```bash
npm run reset-db
```

### Step 3: Confirm deletion
When prompted, type exactly: `DELETE EVERYTHING` (case-sensitive)

---

## Test Login Credentials

After reset, ALL users have password: **Demo@123**

### 10 Citizens:

| Name          | Email                     | Password |
|---------------|---------------------------|----------|
| Rajesh Kumar  | rajesh.kumar@demo.com     | Demo@123 |
| Priya Sharma  | priya.sharma@demo.com     | Demo@123 |
| Amit Patel    | amit.patel@demo.com       | Demo@123 |
| Sneha Desai   | sneha.desai@demo.com      | Demo@123 |
| Vikram Singh  | vikram.singh@demo.com     | Demo@123 |
| Anjali Mehta  | anjali.mehta@demo.com     | Demo@123 |
| Rohit Joshi   | rohit.joshi@demo.com      | Demo@123 |
| Kavita Shah   | kavita.shah@demo.com      | Demo@123 |
| Suresh Reddy  | suresh.reddy@demo.com     | Demo@123 |
| Deepa Nair    | deepa.nair@demo.com       | Demo@123 |

### 2 Police Officers:

| Name                | Email                      | Password | Badge   |
|---------------------|----------------------------|----------|---------|
| Inspector Arjun Rao | arjun.rao@police.gov.in    | Demo@123 | POL001  |
| Officer Meera Iyer  | meera.iyer@police.gov.in   | Demo@123 | POL002  |

### 2 Admins:

| Name                | Email                    | Password |
|---------------------|--------------------------|----------|
| Admin Suresh Kumar  | suresh@admin.gov.in      | Demo@123 |
| Admin Lakshmi Prasad| lakshmi@admin.gov.in     | Demo@123 |

## Test Vehicles

Each citizen owns **1 car + 1 motorcycle** (20 vehicles total)

### Sample Vehicles:

| Owner         | Car Plate  | Car Model         | Bike Plate | Bike Model    |
|---------------|------------|-------------------|------------|---------------|
| Rajesh Kumar  | GJ01AB1001 | Maruti Swift      | GJ01BK2001 | Hero Splendor |
| Priya Sharma  | GJ01AB1002 | Hyundai Creta     | GJ01BK2002 | Honda Activa  |
| Amit Patel    | GJ01AB1003 | Tata Nexon        | GJ01BK2003 | Bajaj Pulsar  |
| ... (7 more citizens with their vehicles) ...

---

## Example Output

```
═══════════════════════════════════════════════════════════
        🔥 NUCLEAR DATABASE RESET WARNING 🔥
═══════════════════════════════════════════════════════════

  ⚠️  This will PERMANENTLY DELETE ALL data including:
     • All Users (citizens, police, admins)
     • All Vehicles
     • All Traffic Videos
     ...

  Type "DELETE EVERYTHING" to confirm (case-sensitive): DELETE EVERYTHING

  ✅ Confirmation received. Starting nuclear reset...

🔥 STEP 1: Dropping ALL tables...
  ✅ Dropped: users
  ✅ Dropped: vehicles
  ...

🏗️  STEP 2: Creating fresh schema from models...
  ✅ All tables created successfully!

🌱 STEP 3: Seeding test data...
  ✅ citizen1@test.com (citizen)
  ✅ police1@test.com (police)
  ...

🎉 DATABASE RESET COMPLETE!
```

---

## Safety Features

✅ **Requires explicit confirmation** - Must type "DELETE EVERYTHING"  
✅ **Shows what will be deleted** - Full list before action  
✅ **Production database URL** - Works with Neon cloud database  
✅ **Transaction safety** - Atomic operations  

---

## Alternative Commands

```bash
# Just seed data (doesn't wipe existing)
npm run seed

# Seed extensive demo data (10 citizens, more violations)
npm run demo:seed

# Verify demo system is working
npm run demo:verify
```

---

## ⚠️ WARNING

**This is NOT reversible!** Once you confirm, all data is permanently deleted.

- ❌ No backups are created automatically
- ❌ Cannot undo after confirmation
- ❌ All uploaded videos/evidence will be lost
- ❌ All user accounts will be deleted

**Use with caution in production environments!**

For production, consider:
1. Taking manual database backup first
2. Using `npm run demo:seed` to add data alongside existing
3. Testing in development environment first

---

## Troubleshooting

**Q: Script asks for password?**  
A: Make sure `.env` file has correct `DATABASE_URL`

**Q: Permission denied?**  
A: Run `chmod +x reset-database-completely.js`

**Q: Tables not dropped?**  
A: Check database connection, ensure admin privileges

**Q: Seed fails after drop?**  
A: Check Sequelize models are properly defined

---

**Created**: 2024  
**Status**: ✅ Production Ready  
**Tested**: Yes
