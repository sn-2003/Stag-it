-- Update payments table to include event_id and ticket_id relationships
ALTER TABLE payments ADD COLUMN IF NOT EXISTS event_id UUID REFERENCES events(id);
ALTER TABLE payments ADD COLUMN IF NOT EXISTS ticket_id UUID REFERENCES tickets(id);

-- Add indexes for better performance
CREATE INDEX IF NOT EXISTS idx_payments_event_id ON payments(event_id);
CREATE INDEX IF NOT EXISTS idx_payments_ticket_id ON payments(ticket_id);

-- Create payment methods enum if not exists
DO $$ BEGIN
    CREATE TYPE payment_method_enum AS ENUM ('razorpay', 'stripe', 'upi', 'card', 'wallet', 'cash');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Update payment_method column to use enum (optional, for better data consistency)
-- ALTER TABLE payments ALTER COLUMN payment_method TYPE payment_method_enum USING payment_method::payment_method_enum;
