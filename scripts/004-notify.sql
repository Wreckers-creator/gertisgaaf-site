CREATE TABLE IF NOT EXISTS gg_notify_subs (
  id SERIAL PRIMARY KEY,
  channel TEXT NOT NULL CHECK (channel IN ('sms', 'email')),
  contact TEXT NOT NULL,
  verified BOOLEAN NOT NULL DEFAULT false,
  code_hash TEXT,
  code_expires_at TIMESTAMPTZ,
  code_attempts INT NOT NULL DEFAULT 0,
  unsubscribe_token TEXT NOT NULL UNIQUE,
  last_notified_on DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  verified_at TIMESTAMPTZ,
  UNIQUE (channel, contact)
);

CREATE TABLE IF NOT EXISTS gg_notify_code_log (
  id SERIAL PRIMARY KEY,
  channel TEXT NOT NULL,
  contact TEXT NOT NULL,
  ip_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS gg_notify_code_log_contact ON gg_notify_code_log (contact, created_at);
CREATE INDEX IF NOT EXISTS gg_notify_code_log_ip ON gg_notify_code_log (ip_hash, created_at);
CREATE INDEX IF NOT EXISTS gg_notify_code_log_time ON gg_notify_code_log (created_at);

CREATE TABLE IF NOT EXISTS gg_live_state (
  platform TEXT PRIMARY KEY,
  live BOOLEAN NOT NULL,
  changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS gg_notify_runs (
  id SERIAL PRIMARY KEY,
  platforms TEXT NOT NULL,
  sms_sent INT NOT NULL DEFAULT 0,
  email_sent INT NOT NULL DEFAULT 0,
  failed INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
