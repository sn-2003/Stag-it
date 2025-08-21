-- Create tickets table
CREATE TABLE IF NOT EXISTS tickets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  event_id UUID REFERENCES events(id) ON DELETE CASCADE,
  ticket_number TEXT UNIQUE NOT NULL,
  qr_code_data TEXT UNIQUE NOT NULL,
  purchase_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  ticket_status TEXT DEFAULT 'active' CHECK (ticket_status IN ('active', 'used', 'cancelled', 'refunded')),
  entry_time TIMESTAMP WITH TIME ZONE,
  amount_paid DECIMAL(10,2) NOT NULL,
  payment_method TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create RLS policies for tickets
ALTER TABLE tickets ENABLE ROW LEVEL SECURITY;

-- Users can view their own tickets
CREATE POLICY "Users can view own tickets" ON tickets
  FOR SELECT USING (auth.uid() = user_id);

-- Users can create tickets (purchase)
CREATE POLICY "Users can purchase tickets" ON tickets
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Club owners can view tickets for their events
CREATE POLICY "Club owners can view event tickets" ON tickets
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM events e
      JOIN clubs c ON e.club_id = c.id
      WHERE e.id = tickets.event_id 
      AND c.owner_id = auth.uid()
    )
  );

-- Club owners can update ticket status (for entry scanning)
CREATE POLICY "Club owners can update ticket status" ON tickets
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM events e
      JOIN clubs c ON e.club_id = c.id
      WHERE e.id = tickets.event_id 
      AND c.owner_id = auth.uid()
    )
  );
