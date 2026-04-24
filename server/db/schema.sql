-- ═══════════════════════════════════════════════════════
-- CareerPath AI — Database Schema
-- ═══════════════════════════════════════════════════════
-- Run with: psql $DATABASE_URL -f schema.sql
--    or:    npm run db:init
-- ═══════════════════════════════════════════════════════

-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ── Users ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  first_name    VARCHAR(100) NOT NULL,
  last_name     VARCHAR(100) DEFAULT '',
  email         VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  university    VARCHAR(255) DEFAULT '',
  course        VARCHAR(255) DEFAULT '',
  year_of_study VARCHAR(50)  DEFAULT '',
  created_at    TIMESTAMPTZ  DEFAULT NOW(),
  updated_at    TIMESTAMPTZ  DEFAULT NOW()
);

-- ── User Preferences (onboarding answers) ─────────────
CREATE TABLE IF NOT EXISTS user_preferences (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  work_style    VARCHAR(100) DEFAULT '',
  motivation    VARCHAR(100) DEFAULT '',
  challenge     VARCHAR(100) DEFAULT '',
  coach_style   VARCHAR(100) DEFAULT '',
  urgency       VARCHAR(100) DEFAULT '',
  timeline      VARCHAR(50)  DEFAULT '6 months',
  updated_at    TIMESTAMPTZ  DEFAULT NOW()
);

-- ── Goals ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS goals (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title         VARCHAR(255) NOT NULL,
  category      VARCHAR(100) DEFAULT 'Other',
  deadline      VARCHAR(100) DEFAULT 'No deadline',
  status        VARCHAR(50)  DEFAULT 'active',
  color         VARCHAR(50)  DEFAULT 'var(--primary)',
  badge_cls     VARCHAR(50)  DEFAULT 'badge-purple',
  chips         TEXT[]       DEFAULT '{}',
  created_at    TIMESTAMPTZ  DEFAULT NOW(),
  updated_at    TIMESTAMPTZ  DEFAULT NOW()
);

-- ── Tasks ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS tasks (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  goal_id       UUID REFERENCES goals(id) ON DELETE SET NULL,
  title         VARCHAR(500) NOT NULL,
  due_date      VARCHAR(100) DEFAULT 'No due date',
  priority      VARCHAR(20)  DEFAULT 'medium',
  done          BOOLEAN      DEFAULT FALSE,
  created_at    TIMESTAMPTZ  DEFAULT NOW(),
  updated_at    TIMESTAMPTZ  DEFAULT NOW()
);

-- ── Network Contacts (AI-suggested people) ────────────
CREATE TABLE IF NOT EXISTS network_contacts (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name          VARCHAR(255) NOT NULL,
  initials      VARCHAR(5)   DEFAULT '',
  role          VARCHAR(255) DEFAULT '',
  badge         VARCHAR(100) DEFAULT '',
  badge_cls     VARCHAR(50)  DEFAULT '',
  reason        TEXT         DEFAULT '',
  bg_color      VARCHAR(50)  DEFAULT '#EDE8FF',
  text_color    VARCHAR(50)  DEFAULT 'var(--violet-t)',
  connected     BOOLEAN      DEFAULT FALSE,
  created_at    TIMESTAMPTZ  DEFAULT NOW()
);

-- ── Outreach Drafts ───────────────────────────────────
CREATE TABLE IF NOT EXISTS outreach_drafts (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  contact_id    UUID REFERENCES network_contacts(id) ON DELETE SET NULL,
  recipient_name VARCHAR(255) NOT NULL,
  recipient_role VARCHAR(255) DEFAULT '',
  initials      VARCHAR(5)   DEFAULT '',
  bg_color      VARCHAR(50)  DEFAULT '#EDE8FF',
  text_color    VARCHAR(50)  DEFAULT 'var(--violet-t)',
  message       TEXT         NOT NULL,
  status        VARCHAR(50)  DEFAULT 'Draft',
  status_cls    VARCHAR(50)  DEFAULT 'badge-amber',
  created_at    TIMESTAMPTZ  DEFAULT NOW(),
  updated_at    TIMESTAMPTZ  DEFAULT NOW()
);

-- ── Chat Messages ─────────────────────────────────────
CREATE TABLE IF NOT EXISTS chat_messages (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role          VARCHAR(20)  NOT NULL,  -- 'user' or 'ai'
  content       TEXT         NOT NULL,
  actions       TEXT[]       DEFAULT '{}',
  created_at    TIMESTAMPTZ  DEFAULT NOW()
);

-- ── User Goals (the high-level goals selected during onboarding) ──
CREATE TABLE IF NOT EXISTS user_goals (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title         VARCHAR(255) NOT NULL,
  created_at    TIMESTAMPTZ  DEFAULT NOW()
);

-- ── User Target Companies ─────────────────────────────
CREATE TABLE IF NOT EXISTS user_companies (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  company_name  VARCHAR(255) NOT NULL,
  created_at    TIMESTAMPTZ  DEFAULT NOW()
);

-- ═══════════════════════════════════════════════════════
-- Indexes for performance
-- ═══════════════════════════════════════════════════════
CREATE INDEX IF NOT EXISTS idx_goals_user       ON goals(user_id);
CREATE INDEX IF NOT EXISTS idx_tasks_user       ON tasks(user_id);
CREATE INDEX IF NOT EXISTS idx_tasks_goal       ON tasks(goal_id);
CREATE INDEX IF NOT EXISTS idx_network_user     ON network_contacts(user_id);
CREATE INDEX IF NOT EXISTS idx_drafts_user      ON outreach_drafts(user_id);
CREATE INDEX IF NOT EXISTS idx_chat_user        ON chat_messages(user_id);
CREATE INDEX IF NOT EXISTS idx_chat_user_time   ON chat_messages(user_id, created_at);
CREATE INDEX IF NOT EXISTS idx_user_goals_user  ON user_goals(user_id);
CREATE INDEX IF NOT EXISTS idx_user_cos_user    ON user_companies(user_id);
