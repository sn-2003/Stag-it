-- Drop the unused Razorpay key columns
ALTER TABLE "Club" 
DROP COLUMN IF EXISTS razorpay_key_id,
DROP COLUMN IF EXISTS razorpay_key_secret,
DROP COLUMN IF EXISTS razorpay_webhook_secret;
