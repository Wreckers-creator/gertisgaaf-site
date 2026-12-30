-- Track when each platform last went live, so a failed run can be retried within the same stream.
ALTER TABLE gg_live_state ADD COLUMN IF NOT EXISTS went_live_at TIMESTAMPTZ;

-- Per-stream (instead of per-day) dedupe, so a second stream on the same day also notifies.
ALTER TABLE gg_notify_subs ADD COLUMN IF NOT EXISTS last_notified_at TIMESTAMPTZ;
