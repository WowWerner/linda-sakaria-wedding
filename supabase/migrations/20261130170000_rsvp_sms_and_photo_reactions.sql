/*
# RSVP confirmation texts and photo reactions

1. rsvps: SMS bookkeeping
  - `sms_status` ('sending' | 'sent' | 'failed' | 'skipped'), `sms_sent_at`, `sms_error`.
  - Written only by the `rsvp-sms` edge function (service role). Guests may now insert only the
    reply fields, so nobody can pre-fill the SMS columns to skip or fake a send.
  - The client generates the reply's `id` (a random UUID) so it can ask the edge function to text
    that reply without being able to read any rsvp rows.

2. photo_reactions
  - One row per (photo, device, reaction). `client_id` is a random UUID kept in the guest's browser.
  - Visitors get no direct table access (it would expose other devices' ids). They use two
    SECURITY DEFINER functions that validate input and rate-limit:
    - `get_photo_reactions(p_client)`: counts per photo and reaction, and which ones are mine.
    - `toggle_photo_reaction(p_photo, p_reaction, p_client)`: adds or removes my reaction.
*/

-- 1. RSVP texts ------------------------------------------------------------------------------

ALTER TABLE rsvps
  ADD COLUMN IF NOT EXISTS sms_status text CHECK (sms_status IN ('sending', 'sent', 'failed', 'skipped')),
  ADD COLUMN IF NOT EXISTS sms_sent_at timestamptz,
  ADD COLUMN IF NOT EXISTS sms_error text CHECK (sms_error IS NULL OR char_length(sms_error) <= 500);

CREATE INDEX IF NOT EXISTS rsvps_sms_sent_at_idx ON rsvps (sms_sent_at) WHERE sms_sent_at IS NOT NULL;

REVOKE INSERT ON rsvps FROM anon, authenticated;
GRANT INSERT (id, name, phone, attending, guests) ON rsvps TO anon, authenticated;

-- 2. Photo reactions -------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS photo_reactions (
  photo_id text NOT NULL CHECK (photo_id ~ '^[a-f0-9]{10}$'),
  reaction text NOT NULL CHECK (reaction IN ('love', 'haha', 'wow', 'cheers')),
  client_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (photo_id, client_id, reaction)
);

CREATE INDEX IF NOT EXISTS photo_reactions_client_recent_idx ON photo_reactions (client_id, created_at DESC);

ALTER TABLE photo_reactions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON photo_reactions FROM anon, authenticated;

CREATE OR REPLACE FUNCTION get_photo_reactions(p_client uuid)
RETURNS TABLE (photo_id text, reaction text, total int, mine boolean)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT r.photo_id, r.reaction, count(*)::int, coalesce(bool_or(r.client_id = p_client), false)
  FROM photo_reactions r
  GROUP BY r.photo_id, r.reaction;
$$;

CREATE OR REPLACE FUNCTION toggle_photo_reaction(p_photo text, p_reaction text, p_client uuid)
RETURNS TABLE (total int, mine boolean)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  recent int;
BEGIN
  IF p_client IS NULL OR p_photo IS NULL OR p_photo !~ '^[a-f0-9]{10}$'
     OR p_reaction IS NULL OR p_reaction NOT IN ('love', 'haha', 'wow', 'cheers') THEN
    RAISE EXCEPTION 'Invalid reaction' USING ERRCODE = '22023';
  END IF;

  DELETE FROM photo_reactions r
  WHERE r.photo_id = p_photo AND r.reaction = p_reaction AND r.client_id = p_client;

  IF NOT FOUND THEN
    SELECT count(*) INTO recent
    FROM photo_reactions r
    WHERE r.client_id = p_client AND r.created_at > now() - interval '1 minute';
    IF recent >= 40 THEN
      RAISE EXCEPTION 'Too many reactions, please slow down' USING ERRCODE = '54000';
    END IF;
    INSERT INTO photo_reactions (photo_id, reaction, client_id) VALUES (p_photo, p_reaction, p_client);
  END IF;

  RETURN QUERY
  SELECT count(*)::int, coalesce(bool_or(r.client_id = p_client), false)
  FROM photo_reactions r
  WHERE r.photo_id = p_photo AND r.reaction = p_reaction;
END;
$$;

REVOKE ALL ON FUNCTION get_photo_reactions(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION toggle_photo_reaction(text, text, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION get_photo_reactions(uuid) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION toggle_photo_reaction(text, text, uuid) TO anon, authenticated;
