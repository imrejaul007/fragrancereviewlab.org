ALTER TABLE research_tasks ADD COLUMN IF NOT EXISTS lead_key text;
CREATE UNIQUE INDEX IF NOT EXISTS research_tasks_unique_lead ON research_tasks(lead_key) WHERE lead_key IS NOT NULL;
