-- Create clubs table
CREATE TABLE IF NOT EXISTS clubs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  location TEXT NOT NULL,
  address TEXT NOT NULL,
  phone TEXT,
  email TEXT,
  website_url TEXT,
  instagram_handle TEXT,
  logo_url TEXT,
  cover_image_url TEXT,
  menu_pdf_url TEXT,
  music_genres TEXT[], -- Array of music genres
  dress_code TEXT,
  age_restriction INTEGER DEFAULT 18,
  capacity INTEGER,
  is_verified BOOLEAN DEFAULT FALSE,
  verification_status TEXT DEFAULT 'pending' CHECK (verification_status IN ('pending', 'approved', 'rejected')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create RLS policies for clubs
ALTER TABLE clubs ENABLE ROW LEVEL SECURITY;

-- Anyone can view approved clubs
CREATE POLICY "Anyone can view approved clubs" ON clubs
  FOR SELECT USING (verification_status = 'approved');

-- Club owners can view and update their own clubs
CREATE POLICY "Club owners can manage own clubs" ON clubs
  FOR ALL USING (auth.uid() = owner_id);

-- Users can create clubs
CREATE POLICY "Users can create clubs" ON clubs
  FOR INSERT WITH CHECK (auth.uid() = owner_id);
