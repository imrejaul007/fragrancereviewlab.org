CREATE TABLE IF NOT EXISTS daily_metrics(
 day date NOT NULL, section text NOT NULL, event text NOT NULL,
 total bigint NOT NULL DEFAULT 0, PRIMARY KEY(day,section,event)
);
