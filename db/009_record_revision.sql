-- Old records have no historical title or summary. Never infer previous values.
ALTER TABLE record_changes ADD COLUMN IF NOT EXISTS previous_title text;
ALTER TABLE record_changes ADD COLUMN IF NOT EXISTS previous_summary text;
