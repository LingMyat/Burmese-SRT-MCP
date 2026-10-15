-- Supabase Schema for Gemini MCP Server with OAuth & User Expirations

-- Enable pgcrypto for bcrypt hashing in SQL
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Create table for MCP Clients / Users
CREATE TABLE IF NOT EXISTS mcp_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  client_id TEXT UNIQUE NOT NULL,
  client_secret_hash TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  is_active BOOLEAN DEFAULT true NOT NULL,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- Index for speedy OAuth client_id lookups
CREATE INDEX IF NOT EXISTS idx_mcp_users_client_id ON mcp_users(client_id);
CREATE INDEX IF NOT EXISTS idx_mcp_users_expires_at ON mcp_users(expires_at);

-- 2. Optional usage logs table to track requests per user
CREATE TABLE IF NOT EXISTS mcp_usage_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES mcp_users(id) ON DELETE CASCADE,
  client_id TEXT NOT NULL,
  tool_name TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_mcp_usage_logs_user_id ON mcp_usage_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_mcp_usage_logs_created_at ON mcp_usage_logs(created_at);

-- 3. Row Level Security (RLS) setup
-- Enable RLS so only service role (your Next.js backend) can query this table
ALTER TABLE mcp_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE mcp_usage_logs ENABLE ROW LEVEL SECURITY;

-- Note: Because your Next.js API routes will use SUPABASE_SERVICE_ROLE_KEY,
-- they bypass RLS automatically for secure server-side authentication.

--------------------------------------------------------------------------------
-- 4. Quick SQL snippet to create a new user license directly in Supabase SQL Editor:
--------------------------------------------------------------------------------
-- INSERT INTO mcp_users (name, client_id, client_secret_hash, expires_at)
-- VALUES (
--   'License #1',
--   'burmese_usr_' || substr(md5(random()::text), 1, 8),
--   crypt('YOUR_CLIENT_SECRET_HERE', gen_salt('bf', 10)),
--   now() + interval '30 days'
-- )
-- RETURNING client_id, expires_at;
