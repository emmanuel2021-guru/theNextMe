-- ═══════════════════════════════════════════════════════
-- CareerPath AI — Schema Additions (v2)
-- ═══════════════════════════════════════════════════════
-- Run AFTER schema.sql:  psql $DATABASE_URL -f schema_v2.sql
-- ═══════════════════════════════════════════════════════

-- ── Proactive Nudges ──────────────────────────────────
CREATE TABLE IF NOT EXISTS nudges (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type          VARCHAR(50) NOT NULL,   -- 'overdue_task', 'unsent_draft', 'inactive', 'deadline_soon'
  message       TEXT NOT NULL,
  metadata      JSONB DEFAULT '{}',
  read          BOOLEAN DEFAULT FALSE,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_nudges_user      ON nudges(user_id);
CREATE INDEX IF NOT EXISTS idx_nudges_unread     ON nudges(user_id, read) WHERE read = false;

-- ── Add linkedin_url to network_contacts if missing ───
ALTER TABLE network_contacts ADD COLUMN IF NOT EXISTS linkedin_url VARCHAR(500) DEFAULT '';
