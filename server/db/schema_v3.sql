-- ═══════════════════════════════════════════════════════
-- CareerPath AI — Schema Additions (v3)
-- ═══════════════════════════════════════════════════════
-- Run: psql $DATABASE_URL -f schema_v3.sql
-- ═══════════════════════════════════════════════════════

-- Track when outreach drafts are marked as sent
ALTER TABLE outreach_drafts ADD COLUMN IF NOT EXISTS sent_at TIMESTAMPTZ DEFAULT NULL;

-- Index for finding drafts needing follow-up
CREATE INDEX IF NOT EXISTS idx_drafts_sent ON outreach_drafts(user_id, sent_at) WHERE sent_at IS NOT NULL;
