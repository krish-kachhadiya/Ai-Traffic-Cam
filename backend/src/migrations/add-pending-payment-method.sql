-- Migration: Add 'pending' to payment_method enum
-- Date: 2026-01-30
-- Purpose: Allow payments to be initiated without selecting a method yet

-- Step 1: Add 'pending' to the enum type
ALTER TYPE payment_method_enum ADD VALUE IF NOT EXISTS 'pending';

-- Step 2: Set default value for payment_method column
ALTER TABLE payments 
ALTER COLUMN payment_method SET DEFAULT 'pending';

-- Note: If you encounter "cannot alter type because column uses the type" error,
-- you may need to use this alternative approach:

-- Alternative approach (if above fails):
-- ALTER TABLE payments ALTER COLUMN payment_method TYPE VARCHAR(20);
-- UPDATE payments SET payment_method = 'pending' WHERE payment_method IS NULL;
-- CREATE TYPE payment_method_enum_new AS ENUM ('pending', 'upi', 'card', 'netbanking', 'wallet', 'cash', 'other');
-- ALTER TABLE payments ALTER COLUMN payment_method TYPE payment_method_enum_new USING payment_method::text::payment_method_enum_new;
-- DROP TYPE payment_method_enum;
-- ALTER TYPE payment_method_enum_new RENAME TO payment_method_enum;

-- Verification query
SELECT column_name, data_type, column_default, is_nullable
FROM information_schema.columns
WHERE table_name = 'payments' AND column_name = 'payment_method';
