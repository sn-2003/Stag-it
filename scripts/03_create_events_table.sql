-- Create events table
CREATE TABLE IF NOT EXISTS events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID REFERENCES clubs(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  event_date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME,
  ticket_price DECIMAL(10,2) NOT NULL DEFAULT 0,
  max_capacity INTEGER,
  current_registrations INTEGER DEFAULT 0,
  event_type TEXT DEFAULT 'regular' CHECK (event_type IN ('regular', 'special', 'private')),
  music_genre TEXT,
  dress_code TEXT,
  age_restriction INTEGER DEFAULT 18,
  image_url TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create RLS policies for events
ALTER TABLE events ENABLE ROW LEVEL SECURITY;

-- Anyone can view active events from approved clubs
CREATE POLICY "Anyone can view active events" ON events
  FOR SELECT USING (
    is_active = TRUE AND 
    EXISTS (
      SELECT 1 FROM clubs 
      WHERE clubs.id = events.club_id 
      AND clubs.verification_status = 'approved'
    )
  );

-- Club owners can manage their events
CREATE POLICY "Club owners can manage events" ON events
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM clubs 
      WHERE clubs.id = events.club_id 
      AND clubs.owner_id = auth.uid()
    )
  );
