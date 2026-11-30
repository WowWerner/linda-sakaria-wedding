/*
# Wedding RSVPs and guest wishes

1. New Tables
- `rsvps`: guest replies to the invitation
  - `id` (uuid, primary key)
  - `name` (text, guest full name)
  - `phone` (text, optional contact)
  - `attending` (boolean, whether the guest will attend)
  - `guests` (int, party size 1-2)
  - `created_at` (timestamptz)
- `wishes`: public messages shown on the invitation
  - `id` (uuid, primary key)
  - `name` (text)
  - `message` (text)
  - `created_at` (timestamptz)

2. Security
- RLS enabled on both tables.
- `rsvps`: visitors (anon) may only INSERT. No SELECT/UPDATE/DELETE, so guest replies
  and phone numbers stay private (viewable by the couple from the dashboard).
- `wishes`: visitors may INSERT and SELECT (wishes are intentionally public on the page).
  No UPDATE/DELETE, so nobody can edit or remove other people's wishes.

3. Notes
1. Length and range checks prevent abusive or malformed input.
*/

CREATE TABLE IF NOT EXISTS rsvps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 120),
  phone text CHECK (phone IS NULL OR char_length(phone) <= 30),
  attending boolean NOT NULL,
  guests int NOT NULL DEFAULT 1 CHECK (guests BETWEEN 0 AND 2),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS wishes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 120),
  message text NOT NULL CHECK (char_length(message) BETWEEN 1 AND 600),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS wishes_created_at_idx ON wishes (created_at DESC);

ALTER TABLE rsvps ENABLE ROW LEVEL SECURITY;
ALTER TABLE wishes ENABLE ROW LEVEL SECURITY;

GRANT INSERT ON rsvps TO anon, authenticated;
GRANT SELECT, INSERT ON wishes TO anon, authenticated;

DROP POLICY IF EXISTS "Guests can submit rsvp" ON rsvps;
CREATE POLICY "Guests can submit rsvp" ON rsvps FOR INSERT
TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "Anyone can read wishes" ON wishes;
CREATE POLICY "Anyone can read wishes" ON wishes FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Guests can post wishes" ON wishes;
CREATE POLICY "Guests can post wishes" ON wishes FOR INSERT
TO anon, authenticated WITH CHECK (true);
